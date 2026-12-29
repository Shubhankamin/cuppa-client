# Backend change request: Google ratings and nearby cafés

For the maintainers of `cuppa-backend` and the Super Admin app. Written 2026-12-29 against backend commit `0a6720f`.
Nothing here exists yet, and `cuppa-client` does not assume it does.

| # | Change | Needed for | Priority |
| --- | --- | --- | --- |
| 1 | Coordinates for every branch (data only, no code) | Distances | Now |
| 2 | A verified Google Place ID on each branch | Ratings | Before ratings |
| 3 | An endpoint that returns live Google ratings | Ratings | Before ratings |
| 4 | Location search on `GET /merchants/cafes` | A large catalogue | Later |

## 1. Coordinates for every branch

Both cafés on staging have `latitude: null, longitude: null`, so customers see them under "Distance unknown".
`PATCH /admin/branches/:branchId` already accepts `latitude` and `longitude` together. A Super Admin should fill
them in, from the café's own location rather than from the Google Places API, whose coordinates may be kept for
30 days only.

## 2. A verified Place ID on each branch

**Why:** a Google listing must be tied to one exact branch. Names are not unique, so the app must not guess.

**Database**, table `merchant.cafe_branches`, all nullable:

| Column | Type | Meaning |
| --- | --- | --- |
| `google_place_id` | `varchar(300)`, unique | Google's id for this branch |
| `google_place_verified_at` | `timestamptz` | When a person confirmed the match |
| `google_place_verified_by` | `uuid`, references the user | Who confirmed it |

**Endpoint:** `PUT /admin/branches/:branchId/google-place`, Super Admin only, written to the audit log.

```json
{ "googlePlaceId": "<place id>", "confirmed": true }
```

- `confirmed` must be `true`. The server sets the verified columns; the client cannot send them.
- `{ "googlePlaceId": null }` removes the link.
- The reply is the admin branch, with `googlePlaceId` and `googlePlaceVerifiedAt`.
- Errors: `VALIDATION_ERROR` for a malformed id, `NOT_FOUND` for the branch, `CONFLICT` if another branch has the id.
- Café owners must not be able to set it: they could point to a better-rated business.

**Admin app:** show a link to the listing on Google Maps, so that the person can compare name and address before
confirming.

**Upkeep:** Place IDs may be stored indefinitely, but they can change. Google advises refreshing those older than
12 months. A Place Details request for `id` alone is free.

## 3. Live Google ratings

**Why the backend:** it holds the Place IDs, and the Google key must stay on a server. The browser sends only
Cuppa branch ids, so the endpoint cannot be used as a general Google Places proxy.

`GET /merchants/branches/google-ratings?branchIds=<uuid>,<uuid>`: public, at most 12 ids, with its own rate limit.

```json
{
  "success": true,
  "message": "Google ratings",
  "data": [
    { "branchId": "<uuid>", "status": "AVAILABLE", "rating": 4.4, "userRatingCount": 312, "googleMapsUri": "https://maps.google.com/?cid=…" },
    { "branchId": "<uuid>", "status": "UNAVAILABLE", "rating": null, "userRatingCount": null, "googleMapsUri": null }
  ]
}
```

The numbers above only show the format.

**Rules**

- Answer only for `ACTIVE` branches of `APPROVED` cafés with a verified Place ID. Anything else is `UNAVAILABLE`.
- `rating` and `userRatingCount` are null when Google has none. Never 0.
- If Google fails (quota, key, timeout, unknown place), still answer 200 with `UNAVAILABLE`. Log the reason without
  the key, and do not send Google's error to the client. Use a timeout of about 3 seconds.
- Join requests for the same place that are in flight at the same moment.
- Send `Cache-Control: no-store`, and do not write ratings to the database, Redis or logs.
- Do not add ratings to `GET /merchants/cafes`: that response is cached, and a slow Google would slow down every
  café list.

**The request to Google**, one per branch:

```http
GET https://places.googleapis.com/v1/places/{PLACE_ID}
X-Goog-Api-Key: <GOOGLE_PLACES_API_KEY>
X-Goog-FieldMask: id,displayName,rating,userRatingCount,googleMapsUri
```

**Environment variable:** `GOOGLE_PLACES_API_KEY`, on the server only.

### What Google's terms mean for this

Read on 2026-12-29. This is our reading, not legal advice.

- **No caching.** The terms forbid caching Google content unless the service-specific terms allow it. We found
  exceptions for Place IDs and, for 30 days, coordinates. We found none for ratings or review counts.
- **Attribution.** The Google Maps logo, or the text "Google Maps" where space is short, inside the same card.
- **Notice.** Google asks apps showing average ratings to tell people about its review policy.
- **Our legal pages.** Cuppa's terms of service must say that the app includes Google Maps content, and link to
  Google's Maps terms and privacy policy. Cuppa has no terms or privacy page yet, so this blocks launching ratings.
- **"Highest rated" sorting.** We found no rule that clearly allows or forbids it. Confirm with Google before
  building it. It also needs a rating for every café in range, not only those on screen.

### Cost

`rating` and `userRatingCount` put each request in the **Place Details Enterprise** tier. One request is one branch;
we found no batch request in the pages we read.

| Price list | Free each month | Then, per 1,000 |
| --- | --- | --- |
| India | 7,000 | $6.00 |
| Global | 1,000 | $20.00 |

Google's India page does not say who qualifies for its prices. Check this on the billing account.

Because ratings cannot be cached, cost follows page views:

| Where ratings show | Requests per view | 10,000 views a month, India | 10,000 views a month, global |
| --- | --- | --- | --- |
| Every card of a full page of 12 | 12 | 113,000 billed, about $678 | 119,000 billed, about $2,380 |
| Only on the café's own page, one branch | 1 | 3,000 billed, about $18 | 9,000 billed, about $180 |

**Recommendation:** start with ratings on the café page only, then decide about the cards once real traffic is known.
**To decide:** cards or café page. The endpoint is the same for both.

### Google Cloud setup

1. Use a Google Cloud project with billing, separate from any browser key.
2. Enable **Places API (New)** only.
3. Create a key for this server alone. Restrict it to Places API (New), and to the server's outgoing IP addresses.
   Check that Render provides fixed ones for our plan.
4. Set a daily quota for Place Details. A budget alert warns but does not stop spending; a quota does.
5. Put the key in the host's secret settings as `GOOGLE_PLACES_API_KEY`. Never commit it.

## 4. Location search

**Why later:** `cuppa-client` now loads every café, 100 at a time, and sorts them in the browser. That is correct
and keeps the customer's position on their device, but it grows with the catalogue. Move it to the server at around
500 cafés.

`GET /merchants/cafes?latitude=<number>&longitude=<number>&radiusKm=<1–50>`, with the existing `search`, `page` and
`limit`.

- All three parameters come together, or `VALIDATION_ERROR`.
- Sorted by the closest `ACTIVE` branch. Each café gains `nearestBranchId` and `distanceMeters`.
- Cafés whose open branches have no coordinates are left out, and counted in `meta.withoutLocation`.
- Do not log the coordinates. The client would round them to three decimals, about 100 m.
- Public, like today. An index on latitude and longitude is enough at this size.

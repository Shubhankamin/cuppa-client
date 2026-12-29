import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCurrentLocation } from "@/hooks/use-current-location";

const getCurrentPosition = vi.fn<Geolocation["getCurrentPosition"]>();
const coords = { latitude: 12.97, longitude: 77.64, accuracy: 40 };

const install = (geolocation: unknown) =>
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: geolocation });
const answer = (call = 0) => act(() => getCurrentPosition.mock.calls[call]![0]({ coords } as GeolocationPosition));
const fail = (code: number, call = 0) =>
  act(() => getCurrentPosition.mock.calls[call]![1]!({ code } as GeolocationPositionError));

beforeEach(() => {
  getCurrentPosition.mockReset();
  install({ getCurrentPosition });
});
afterEach(() => install(undefined));

it("asks only when told to, and once at a time", () => {
  const { result } = renderHook(() => useCurrentLocation());
  expect(getCurrentPosition).not.toHaveBeenCalled();
  act(() => result.current.locate());
  act(() => result.current.locate());
  expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  expect(result.current.locating).toBe(true);
});

it("gives the position, and keeps it out of storage", () => {
  const onFound = vi.fn();
  const { result } = renderHook(() => useCurrentLocation());
  act(() => result.current.locate({ onFound }));
  answer();
  expect(result.current).toMatchObject({ position: coords, locating: false, problem: null });
  expect(onFound).toHaveBeenCalledOnce();
  expect(localStorage.length + sessionStorage.length).toBe(0);
});

it.each([[1, "denied"], [2, "unavailable"], [3, "timeout"]])("reports error %i as %s", (code, problem) => {
  const { result } = renderHook(() => useCurrentLocation());
  act(() => result.current.locate());
  fail(code);
  expect(result.current).toMatchObject({ position: null, locating: false, problem });
});

it("reports a browser without geolocation", () => {
  install(undefined);
  const { result } = renderHook(() => useCurrentLocation());
  act(() => result.current.locate());
  expect(result.current).toMatchObject({ locating: false, problem: "unsupported" });
});

it("keeps the last position when a refresh fails, and does not reuse an old one", () => {
  const { result } = renderHook(() => useCurrentLocation());
  act(() => result.current.locate());
  answer();
  act(() => result.current.locate({ fresh: true }));
  expect(getCurrentPosition.mock.calls[1]![2]).toMatchObject({ maximumAge: 0 });
  fail(3, 1);
  expect(result.current).toMatchObject({ position: coords, problem: "timeout" });
});

it("ignores an answer that comes after the customer chose something else", () => {
  const { result } = renderHook(() => useCurrentLocation());
  act(() => result.current.locate());
  act(() => result.current.clear());
  answer();
  expect(result.current.position).toBeNull();
});

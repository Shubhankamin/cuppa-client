const steps = [
  { title: "Choose a membership", body: "Pick the number of credits that suits how often you go out for coffee." },
  { title: "Find a café", body: "Browse independent cafés and see which drinks you can have with your credits." },
  { title: "Show your code", body: "Tap Redeem at the counter. The barista scans your code and makes your drink." },
];

export function Steps() {
  return (
    <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
      {steps.map((step, index) => (
        <li key={step.title} className="border-t-2 border-caramel pt-5">
          <span aria-hidden className="font-heading text-sm font-bold text-coffee">
            {index + 1}
          </span>
          <h3 className="mt-1 text-xl font-semibold">{step.title}</h3>
          <p className="mt-2 text-muted-foreground">{step.body}</p>
        </li>
      ))}
    </ol>
  );
}

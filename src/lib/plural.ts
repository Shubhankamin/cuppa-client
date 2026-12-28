/** plural(1, "credit") is "1 credit", plural(8, "credit") is "8 credits". */
export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

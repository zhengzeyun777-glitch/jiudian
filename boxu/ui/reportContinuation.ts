import type { DbHistoryItem } from "../../src/renderer/src/screens/Chat/sessionHistory";

export function reportContinuation(
  items: DbHistoryItem[],
  notice: string,
): DbHistoryItem[] {
  const report = items.findLast(
    (item) => item.kind === "assistant" && item.content,
  );
  if (!report?.content) throw new Error("No assistant report available");
  return [
    {
      kind: "assistant",
      id: report.id,
      content:
        notice +
        "\n\n" +
        report.content
          .slice(0, 32000)
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n"),
    },
  ];
}

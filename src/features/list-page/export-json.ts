/** The selected records among the visible ones, in display order. */
export function selectVisibleRecords<TRecord extends { readonly id: string }>(
  visibleRecords: readonly TRecord[],
  selectedIds: ReadonlySet<string>,
): TRecord[] {
  return visibleRecords.filter(({ id }) => selectedIds.has(id));
}

/** An indented JSON array of the records exactly as given. */
export function serializeRecords(records: readonly unknown[]): string {
  return `${JSON.stringify(records, null, 2)}\n`;
}

/**
 * Downloads text as a JSON file without any request. `page` is replaceable in
 * unit tests. The object URL is always revoked, but in a later task, because
 * some browsers start reading it only after the click has been handled.
 */
export function downloadJson(
  json: string,
  fileName: string,
  page: Document = document,
): void {
  const url = URL.createObjectURL(
    new Blob([json], { type: "application/json" }),
  );
  try {
    const link = page.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

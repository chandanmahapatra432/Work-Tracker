import type { Client } from "@/db/schema";

/** The client's details as the lines of a "Bill to" block. */
export function clientBillTo(client: Pick<Client, "name" | "company" | "email" | "address">): string {
  return [client.name, client.company, client.email, client.address]
    .filter((line): line is string => !!line && line.trim() !== "")
    .join("\n");
}

/** What actually prints on an invoice: the saved text if there is any, else the client's details. */
export function billToLines(
  invoice: { billTo: string | null },
  client: Pick<Client, "name" | "company" | "email" | "address">
): string[] {
  const text = invoice.billTo && invoice.billTo.trim() !== "" ? invoice.billTo : clientBillTo(client);
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

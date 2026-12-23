"use client";

import { useState, useTransition } from "react";
import { ListChecks, X } from "lucide-react";
import { toast } from "sonner";
import {
  removeInvoiceItem,
  removeVideoFromInvoice,
  updateInvoiceBillTo,
  type ActionResult,
} from "@/app/actions/work";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { InvoiceItem, Video } from "@/db/schema";
import { formatCurrency } from "@/lib/currency";

function RemoveButton({
  label,
  description,
  onConfirm,
}: {
  label: string;
  description: string;
  onConfirm: () => Promise<ActionResult>;
}) {
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await onConfirm();
      if (result.error) toast.error(result.error);
      else toast.success("Removed from invoice");
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Remove ${label}`} disabled={isPending}>
          <X className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {label}?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm}>Remove</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function BillToEditor({ invoiceId, initial }: { invoiceId: string; initial: string }) {
  const [text, setText] = useState(initial);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      const result = await updateInvoiceBillTo(invoiceId, text);
      if (result.error) toast.error(result.error);
      else toast.success("Bill to updated");
    });
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={`bill-to-${invoiceId}`}>Bill to</Label>
      <Textarea
        id={`bill-to-${invoiceId}`}
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Printed on the PDF. Leave it empty to use the client&apos;s own details.
        </p>
        <Button size="sm" onClick={handleSave} disabled={isPending || text === initial}>
          {isPending ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}

export function InvoiceContentsDialog({
  invoiceId,
  invoiceNumber,
  billTo,
  videos,
  items,
}: {
  invoiceId: string;
  invoiceNumber: string;
  billTo: string;
  videos: Video[];
  items: InvoiceItem[];
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Items on ${invoiceNumber}`}>
          <ListChecks className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{invoiceNumber}</DialogTitle>
          <DialogDescription>
            Change who it&apos;s billed to, or remove a video to take it off this invoice. A removed
            video goes back to unbilled and the total updates.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <BillToEditor invoiceId={invoiceId} initial={billTo} />

          <div className="space-y-2">
            <p className="text-sm font-medium">Videos</p>
            {videos.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{v.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {v.date} · {formatCurrency(v.price)}
                  </p>
                </div>
                <RemoveButton
                  label={v.name}
                  description="It goes back to unbilled and can be put on another invoice. The invoice total updates."
                  onConfirm={() => removeVideoFromInvoice(v.id)}
                />
              </div>
            ))}
          </div>

          {items.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Extra items</p>
              {items.map((i) => (
                <div
                  key={i.id}
                  className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{i.description}</p>
                    <p className="text-xs text-muted-foreground">{formatCurrency(i.amount)}</p>
                  </div>
                  <RemoveButton
                    label={i.description}
                    description="This extra item is deleted and the invoice total updates."
                    onConfirm={() => removeInvoiceItem(i.id)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

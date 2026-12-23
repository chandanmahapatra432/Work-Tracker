"use client";

import { useTransition } from "react";
import { ListChecks, X } from "lucide-react";
import { toast } from "sonner";
import { removeInvoiceItem, removeVideoFromInvoice, type ActionResult } from "@/app/actions/work";
import { Button } from "@/components/ui/button";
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

export function InvoiceContentsDialog({
  invoiceNumber,
  videos,
  items,
}: {
  invoiceNumber: string;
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
            Remove a video to take it off this invoice. It goes back to unbilled and the total updates.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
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

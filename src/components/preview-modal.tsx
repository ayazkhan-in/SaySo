import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, X } from "lucide-react";
import type { ShopListing } from "@/lib/sayso-data";

interface PreviewModalProps {
  listing: ShopListing | null;
  onClose: () => void;
  onOpenStudio: (listing: ShopListing) => void;
}

export function PreviewModal({ listing, onClose, onOpenStudio }: PreviewModalProps) {
  useEffect(() => {
    if (!listing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [listing, onClose]);

  return (
    <AnimatePresence>
      {listing && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/35 p-4 backdrop-blur-sm sm:items-center"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-[440px] flex-col gap-[18px] rounded-[30px] border border-white bg-white/95 p-6 shadow-[0_32px_80px_-20px_rgba(17,17,19,0.35)] backdrop-blur-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="mb-2 inline-flex rounded-full bg-positive-bg px-2.5 py-1 text-[12px] font-semibold text-positive-ink">
                  Google Listing Locked
                </span>
                <h3
                  id="modal-title"
                  className="text-[clamp(1.35rem,2.2vw,1.65rem)] leading-tight font-bold tracking-[-0.025em] text-ink"
                >
                  {listing.name}
                </h3>
                <p className="text-[13.5px] text-ink-muted">{listing.address}</p>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={onClose}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f2f2f7] text-ink hover:bg-[#e5e5ea]"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1 rounded-[18px] bg-surface p-3.5">
                <span className="text-[12px] font-medium text-ink-muted">Google Rating</span>
                <strong className="tabular text-[24px] font-bold tracking-[-0.03em]">
                  {listing.rating}
                </strong>
              </div>
              <div className="flex flex-col gap-1 rounded-[18px] bg-surface p-3.5">
                <span className="text-[12px] font-medium text-ink-muted">Reviews Synced</span>
                <strong className="tabular text-[24px] font-bold tracking-[-0.03em]">
                  {listing.count}
                </strong>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-[18px] bg-surface p-3.5">
              <div className="flex items-center gap-2.5 text-[14px] font-medium text-ink">
                <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-positive" />
                <span>{listing.count} Google reviews analyzed</span>
              </div>
              <div className="flex items-center gap-2.5 text-[14px] font-medium text-ink">
                <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-positive" />
                <span>Themes &amp; 5 Story templates ready</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenStudio(listing)}
              className="btn-bevel-primary inline-flex min-h-[54px] w-full cursor-pointer items-center justify-center rounded-full text-[16px] font-semibold transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97]"
            >
              Open in Story Studio
            </button>

            <p className="text-center text-[12.5px] text-ink-muted">
              Sample preview using demo data. Live Google lookup launches with the SaySo web app.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

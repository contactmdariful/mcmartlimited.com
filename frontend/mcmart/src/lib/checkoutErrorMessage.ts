// Maps a structured create-order-secure business-error payload into a
// user-facing Bengali message. Keeps UI components free from copy logic
// and ensures both landing checkouts use identical strings.

import type { EdgeFnErrorBody } from "./edgeFnError";

function formatRetryWindow(seconds?: number): string {
  if (!seconds || seconds <= 0) return "";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0 && minutes > 0) return ` (প্রায় ${hours} ঘণ্টা ${minutes} মিনিট পর চেষ্টা করুন)`;
  if (hours > 0) return ` (প্রায় ${hours} ঘণ্টা পর চেষ্টা করুন)`;
  if (minutes > 0) return ` (প্রায় ${minutes} মিনিট পর চেষ্টা করুন)`;
  return "";
}

export function checkoutBusinessMessage(body: EdgeFnErrorBody | null | undefined): string | null {
  if (!body) return null;
  const code = body.code as string | undefined;
  const errorTag = (body as any).error as string | undefined;
  const serverMessage = (body as any).message as string | undefined;
  const fallback = (body.error as string | undefined) ?? null;

  // Newer edge-function responses (BLOCKED_USER, ACTIVE_ORDER_EXISTS,
  // SERVICE_UNAVAILABLE) put the human message under `message` and the tag
  // under `error`. Prefer that when present.
  if (errorTag === "ACTIVE_ORDER_EXISTS") {
    return serverMessage ??
      "আপনার একটি অর্ডার প্রসেসে আছে। ডেলিভারি শেষ না হওয়া পর্যন্ত নতুন অর্ডার করা যাবে না।";
  }
  if (errorTag === "BLOCKED_USER") {
    return serverMessage ?? "আপনার ডিভাইস বা IP ব্লক করা হয়েছে";
  }
  if (errorTag === "NEW_CUSTOMER_NOT_ALLOWED" || code === "NEW_CUSTOMER_NOT_ALLOWED") {
    return serverMessage ??
      "নতুন কাস্টমার অর্ডার করতে পারবেন না। আগে টিমের সাথে যোগাযোগ করুন।";
  }

  switch (code) {
    case "ORDER_LIMIT_EXCEEDED":
      return (
        "এই নাম্বার দিয়ে নির্ধারিত সময়ের মধ্যে অর্ডার করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা সাপোর্টে যোগাযোগ করুন।" +
        formatRetryWindow(body.retry_after_seconds)
      );
    case "OTP_REQUIRED":
      return fallback ?? "নতুন কাস্টমার হিসেবে অর্ডার করতে মোবাইল OTP ভেরিফাই করুন।";
    case "BLOCKED":
      return fallback ?? "এই নাম্বার থেকে অর্ডার নেওয়া বন্ধ আছে। সাপোর্টে যোগাযোগ করুন।";
    case "ADVANCE_REQUIRED":
      return fallback ?? "আপনার ডেলিভারি রেটিং কম। অর্ডার কনফার্ম করতে অগ্রিম পেমেন্ট প্রয়োজন।";
    case "GATEWAY_NOT_CONFIGURED":
      return fallback ?? "পেমেন্ট গেটওয়ে এখন সক্রিয় নেই। আমাদের হটলাইনে কল করুন।";
    case "INVALID_PHONE":
      return fallback ?? "সঠিক মোবাইল নাম্বার দিন।";
    case "INVALID_NAME":
      return fallback ?? "নাম লিখুন।";
    case "INVALID_ADDRESS":
    case "ADDRESS_REQUIRED":
      return fallback ?? "সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন।";
    case "VALIDATION_ERROR":
    case "NO_ITEMS":
    case "BAD_TOTAL":
      return fallback ?? "অর্ডার তথ্যে সমস্যা আছে। আবার চেষ্টা করুন।";
    default:
      return fallback;
  }
}

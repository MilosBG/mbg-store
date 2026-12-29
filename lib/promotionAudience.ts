import "server-only";

// Old codes have no audience. A partial/private record must never become public.
export function publicOffers() {
  return {
    $or: [{ audience: "all" }, { audience: { $exists: false } }],
    recipientClerkId: null,
  };
}

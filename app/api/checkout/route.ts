/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { persistCheckoutOrder } from "@/lib/ordersSync";

function resolveAdminBase() {
  const explicit = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (explicit && explicit.length > 0) {
    return explicit.replace(/\/$/, "");
  }
  if (process.env.NODE_ENV !== "production") {
    const fallback = "http://localhost:3000/api";
    console.warn("[api/checkout] NEXT_PUBLIC_API_URL missing – falling back to", fallback);
    return fallback;
  }
  throw new Error("NEXT_PUBLIC_API_URL is not configured.");
}

const ADMIN_API_BASE = resolveAdminBase();
const ADMIN_SERVICE_TOKEN = process.env.ADMIN_SERVICE_TOKEN || process.env.STOREFRONT_SERVICE_TOKEN;

export async function POST(req: NextRequest) {
  if (!ADMIN_SERVICE_TOKEN) {
    return NextResponse.json(
      {
        error:
          "ADMIN_SERVICE_TOKEN is missing. Please set it so the storefront can authenticate with mbg-admin.",
      },
      { status: 500 },
    );
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
  const { userId } = await auth();
  // Ignore identity claims in JSON, including for the legacy order sync.
  const input = payload as Record<string, unknown>;
  const customer = input.customer && typeof input.customer === "object" ? input.customer : {};
  payload = { ...input, customer: { ...customer, clerkId: userId ?? "" } };

  const candidateEndpoints = buildAdminCheckoutEndpoints(ADMIN_API_BASE);
  let lastError: { status: number; message: string } | null = null;

  for (const endpoint of candidateEndpoints) {
    try {
      const adminResponse = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ADMIN_SERVICE_TOKEN}`,
          ...(userId ? { "x-mbg-shopper": userId } : {}),
          "X-Storefront-Service-Token": ADMIN_SERVICE_TOKEN,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      });

      const contentType = adminResponse.headers.get("content-type")?.toLowerCase() ?? "";
      const text = await adminResponse.text();
      let data: any = null;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = { raw: text };
        }
      }

      const looksLikeClerk =
        adminResponse.url?.includes("sign-in") ||
        (typeof data?.raw === "string" && data.raw.toLowerCase().includes("clerk"));

      if (looksLikeClerk || adminResponse.status === 401 || adminResponse.status === 403) {
        lastError = {
          status: adminResponse.status,
          message:
            "mbg-admin rejected the service token. Ensure the admin endpoint trusts ADMIN_SERVICE_TOKEN and exposes /storefront/checkout.",
        };
        continue;
      }

      if (!adminResponse.ok) {
        return NextResponse.json(data ?? { error: "Checkout request failed." }, { status: adminResponse.status });
      }

      if (!contentType.includes("application/json")) {
        lastError = {
          status: 502,
          message: "Unexpected checkout response format.",
        };
        continue;
      }

      try {
        // Admin's canonical checkout has already stored the order. Re-inserting
        // it from client prices would duplicate stock changes and lose discounts.
        if (!(typeof data?.orderId === "string" && data.orderId.trim())) {
          await persistCheckoutOrder(payload, data);
        }
      } catch (error) {
        throw new Error(
          error instanceof Error
            ? `Failed to sync order with mbg-admin: ${error.message}`
            : "Failed to sync order with mbg-admin.",
        );
      }

      return NextResponse.json(data ?? { approveUrl: null });
    } catch (error) {
      lastError = {
        status: 502,
        message: `Checkout proxy request failed: ${String(error)}`,
      };
    }
  }

  return NextResponse.json(
    {
      error:
        lastError?.message ??
        "Checkout service is unreachable. Please try again later or verify mbg-admin storefront integration.",
      details: lastError,
    },
    { status: lastError?.status ?? 502 },
  );
}

function buildAdminCheckoutEndpoints(base: string): string[] {
  const endpoints = new Set<string>();
  const cleaned = base.replace(/\/$/, "");
  endpoints.add(`${cleaned}/storefront/checkout`);
  endpoints.add(`${cleaned}/checkout`);
  return Array.from(endpoints);
}

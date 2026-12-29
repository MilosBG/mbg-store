import "server-only";
import { publicOffers } from "./promotionAudience";
import { getAdminDb } from "@/lib/adminDb";
import { welcomeValues, type WelcomeValues } from "./welcome-settings";

export type WelcomePublic = WelcomeValues & { revision: string };

export async function getWelcomeSettings(): Promise<WelcomePublic | null> {
  try {
    const db = await getAdminDb();
    // Distinguish an empty collection from a deliberate decision to turn off the pop-up.
    const data = await db.collection("welcomesettings").findOne({ key: "home" });
    if (data && data.enabled !== true) return null;
    const date = data?.updatedAt;
    const time = date instanceof Date ? date.getTime() :
      typeof date === "string" ? Date.parse(date) : NaN;
    const revision = Number.isFinite(time) ? new Date(time).toISOString()
      : data ? "v1" : "social-defaults-v1";
    const settings = welcomeValues(data);
    // This shared popup never distributes a private offer.
    if (settings.promoCode) {
      const offer = await db.collection("promotions").findOne(
        { code: settings.promoCode, ...publicOffers() }, { projection: { _id: 1 } },
      );
      if (!offer) {
        settings.promoCode = "";
        settings.promoEn = "";
        settings.promoFr = "";
      }
    }
    return { ...settings, revision };
  } catch (error) {
    console.error("[welcome] Unable to load welcome settings.", error);
    return null;
  }
}

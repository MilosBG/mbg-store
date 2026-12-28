import { FaFacebook, FaInstagram, FaThreads, FaYoutube } from "react-icons/fa6";
import { SiDailymotion } from "react-icons/si";
import type { IconType } from "react-icons";
import type { SocialKey } from "@/lib/welcome-settings";

export const socialIcons: Record<SocialKey, IconType> = {
  instagram: FaInstagram,
  youtube: FaYoutube,
  facebook: FaFacebook,
  threads: FaThreads,
  dailymotion: SiDailymotion,
};

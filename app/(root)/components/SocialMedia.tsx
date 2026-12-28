import React from "react";

import { cn } from "@/lib/utils";
import { TiSocialInstagram, TiSocialYoutube } from "react-icons/ti";
import { FaSquareThreads } from "react-icons/fa6";
import { SiDailymotion } from "react-icons/si";
import Link from "next/link";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FaFacebookSquare } from "react-icons/fa";

interface Props {
  className?: string;
  iconClassName?: string;
}

const socialLink = [
  {
    title: "INSTAGRAM : @m.i.l.o.s.bg",
    href: "https://www.instagram.com/m.i.l.o.s.bg/",
    icon: <TiSocialInstagram size={16} />,
  },
  {
    title: "YOUTUBE : @milos-bg",
    href: "https://www.youtube.com/@milos-bg",
    icon: <TiSocialYoutube size={16} />,
  },
  {
    title: "FACEBOOK : @milos-bg",
    href: "https://www.facebook.com/people/Milos-BG/61596312179428/",
    icon: <FaFacebookSquare size={16} />,
  },
  {
    title: "THREADS : @m.i.l.o.s.bg",
    href: "https://www.threads.com/@m.i.l.o.s.bg",
    icon: <FaSquareThreads size={16} />,
  },
  {
    title: "DAILYMOTION : @m.i.l.o.s.bg",
    href: "https://www.dailymotion.com/user/m.i.l.o.s.bg",
    icon: <SiDailymotion size={16} />,
  },
];

const SocialMedia = ({ className, iconClassName }: Props) => {
  return (
    <TooltipProvider>
      <div className={cn("flex items-center justify-start gap-3.5", className)}>
        {socialLink?.map((item) => (
          <Tooltip key={item?.title}>
            <TooltipTrigger asChild>
              <Link
                key={item?.title}
                target="_blank"
                rel="noopener noreferrer"
                href={item?.href}
                className={cn("social-media", iconClassName)}
              >
                {item?.icon}
              </Link>
            </TooltipTrigger>
            <TooltipContent>{item?.title}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </TooltipProvider>
  );
};

export default SocialMedia;

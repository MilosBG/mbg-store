import { cn } from "@/lib/utils";
import { socialLink } from "@/lib/welcome-settings";
import Link from "next/link";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { socialIcons } from "./SocialIcons";

interface Props {
  className?: string;
  iconClassName?: string;
}

export default function SocialMedia({ className, iconClassName }: Props) {
  return (
    <TooltipProvider>
      <div className={cn("flex items-center justify-start gap-3.5", className)}>
        {socialLink.map(({ key, name, handle, href }) => {
          const Icon = socialIcons[key];
          const title = `${name} · ${handle}`;
          return (
            <Tooltip key={key}>
              <TooltipTrigger asChild>
                <Link
                  target="_blank" rel="noopener noreferrer" href={href}
                  aria-label={title} className={cn("social-media", iconClassName)}
                >
                  <Icon size={16} aria-hidden="true" />
                </Link>
              </TooltipTrigger>
              <TooltipContent>{title}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}

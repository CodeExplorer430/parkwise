import { getUserInitials } from "@/lib/avatar";

interface UserAvatarProps {
  fullName?: string | null;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  xs: "h-7 w-7 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-base",
  xl: "h-20 w-20 text-xl",
};

export const UserAvatar = ({
  fullName,
  avatarUrl,
  size = "sm",
  className = "",
}: UserAvatarProps) => {
  const initials = getUserInitials(fullName);
  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={`${fullName ?? "Campus user"} profile photo`}
        className={`${sizeClass} rounded-full object-cover border border-border bg-muted shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={`${fullName ?? "Campus user"} avatar initials`}
      className={`${sizeClass} rounded-full bg-sidebar-primary text-sidebar-primary-foreground font-bold flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {initials}
    </div>
  );
};

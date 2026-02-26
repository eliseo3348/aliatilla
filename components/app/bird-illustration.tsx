import { cn } from "@/lib/utils"

export function BirdIllustration({
  className,
  variant = "perched",
}: {
  className?: string
  variant?: "perched" | "flying" | "nest"
}) {
  if (variant === "flying") {
    return (
      <svg
        viewBox="0 0 120 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("text-primary/30", className)}
        aria-hidden="true"
      >
        <path
          d="M60 45C45 30 25 20 10 25C25 28 40 35 55 48C50 45 35 42 20 43C38 46 50 52 58 50"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M60 45C75 30 95 20 110 25C95 28 80 35 65 48C70 45 85 42 100 43C82 46 70 52 62 50"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="48" r="3" fill="currentColor" opacity="0.5" />
      </svg>
    )
  }

  if (variant === "nest") {
    return (
      <svg
        viewBox="0 0 120 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn("text-primary/30", className)}
        aria-hidden="true"
      >
        <path
          d="M30 70C30 70 40 55 55 50C55 50 50 45 55 38C60 31 70 33 68 40C66 47 60 48 60 48"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="63" cy="37" r="1.5" fill="currentColor" opacity="0.6" />
        <path
          d="M67 42C69 43 70 42 70 42"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="60"
          cy="78"
          rx="30"
          ry="10"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <ellipse
          cx="52"
          cy="75"
          rx="4"
          ry="5"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.5"
        />
        <ellipse
          cx="63"
          cy="74"
          rx="4"
          ry="5"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.5"
        />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("text-primary/30", className)}
      aria-hidden="true"
    >
      <path
        d="M35 60C35 60 30 50 35 42C40 34 50 32 55 36C60 40 58 48 52 50C52 50 58 50 65 45"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="46" cy="40" r="1.5" fill="currentColor" opacity="0.6" />
      <path
        d="M52 43C54 44 56 43 56 43"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M45 50C40 55 38 65 38 65"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M50 52C48 58 48 65 48 65"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M25 65L75 65"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3 4"
      />
    </svg>
  )
}

export function EmptyState({
  title,
  description,
  action,
  variant = "perched",
}: {
  title: string
  description: string
  action?: React.ReactNode
  variant?: "perched" | "flying" | "nest"
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12 px-4 text-center">
      <BirdIllustration variant={variant} className="h-24 w-24" />
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{description}</p>
      </div>
      {action}
    </div>
  )
}

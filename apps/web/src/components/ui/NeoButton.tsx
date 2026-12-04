"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type NeoButtonVariant = "gold" | "paccha" | "white" | "ghost" | "danger";
export type NeoButtonSize = "sm" | "md" | "lg";

export interface NeoButtonBaseProps {
  variant?: NeoButtonVariant;
  size?: NeoButtonSize;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
  children: React.ReactNode;
  "data-testid"?: string;
  "aria-label"?: string;
  disabled?: boolean;
  "data-disabled"?: boolean | "true" | "false";
}

export type NeoButtonProps =
  | (NeoButtonBaseProps & {
      href: string;
      prefetch?: boolean;
      target?: string;
      rel?: string;
      onClick?: React.MouseEventHandler<HTMLAnchorElement>;
      type?: never;
    })
  | (NeoButtonBaseProps &
      Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className" | "disabled"> & {
        href?: undefined;
      });

const VARIANT_VARS: Record<NeoButtonVariant, React.CSSProperties> = {
  gold: {
    ["--neo-bg" as string]: "var(--tola-gold)",
    ["--neo-fg" as string]: "#0d0d0f",
    ["--neo-border" as string]: "var(--tola-gold-border)",
    ["--neo-shadow" as string]: "var(--tola-gold-shadow)",
  },
  paccha: {
    ["--neo-bg" as string]: "var(--neo-paccha)",
    ["--neo-fg" as string]: "var(--paccha-ink)",
    ["--neo-border" as string]: "var(--paccha-border)",
    ["--neo-shadow" as string]: "var(--paccha-shadow)",
  },
  white: {
    ["--neo-bg" as string]: "var(--neo-white-bg)",
    ["--neo-fg" as string]: "var(--neo-white-fg)",
    ["--neo-border" as string]: "var(--neo-white-border)",
    ["--neo-shadow" as string]: "var(--neo-white-shadow)",
  },
  ghost: {
    ["--neo-bg" as string]: "transparent",
    ["--neo-fg" as string]: "var(--fg)",
    ["--neo-border" as string]: "var(--pop-border)",
    ["--neo-shadow" as string]: "var(--pop-border)",
  },
  danger: {
    ["--neo-bg" as string]: "var(--danger)",
    ["--neo-fg" as string]: "var(--danger-foreground)",
    ["--neo-border" as string]: "var(--danger-border)",
    ["--neo-shadow" as string]: "var(--danger-shadow)",
  },
};

const SIZE_CLASSES: Record<NeoButtonSize, string> = {
  sm: "min-h-[44px] sm:min-h-[40px] px-4 py-2 text-[13px] gap-2",
  md: "min-h-[48px] px-5 sm:px-6 py-2.5 text-[14px] gap-2.5",
  lg: "min-h-[56px] px-6 sm:px-7 py-3 text-[15px] gap-3",
};

/**
 * 3D extruded 0px NeoPOP action block.
 * Actions are sharp (`0px`), containers are soft (`24px`).
 */
export function NeoButton(props: NeoButtonProps) {
  const {
    variant = "gold",
    size = "md",
    iconLeft,
    iconRight,
    fullWidth = false,
    className,
    children,
    disabled,
    "data-disabled": dataDisabled,
  } = props;

  const isDisabled = Boolean(disabled) || dataDisabled === true || dataDisabled === "true";

  const sharedClasses = cn(
    "neopop-btn inline-flex shrink-0 items-center justify-center font-sans font-bold tracking-[0.01em] whitespace-normal text-center leading-snug sm:whitespace-nowrap select-none no-underline",
    SIZE_CLASSES[size],
    fullWidth && "w-full",
    className,
  );

  const content = (
    <>
      {iconLeft ? (
        <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
          {iconLeft}
        </span>
      ) : null}
      <span className="inline-flex items-center justify-center">{children}</span>
      {iconRight ? (
        <span className="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
          {iconRight}
        </span>
      ) : null}
    </>
  );

  if (typeof props.href === "string") {
    const {
      href,
      prefetch,
      target,
      rel,
      onClick,
      "data-testid": testId,
      "aria-label": ariaLabel,
    } = props;

    return (
      <Link
        href={href}
        prefetch={prefetch}
        target={target}
        rel={rel}
        onClick={isDisabled ? (e) => e.preventDefault() : onClick}
        aria-disabled={isDisabled || undefined}
        data-disabled={isDisabled ? "true" : undefined}
        data-neopop-variant={variant}
        data-testid={testId}
        aria-label={ariaLabel}
        style={VARIANT_VARS[variant]}
        className={sharedClasses}
      >
        {content}
      </Link>
    );
  }

  const {
    type = "button",
    variant: _v,
    size: _s,
    iconLeft: _il,
    iconRight: _ir,
    fullWidth: _fw,
    className: _c,
    children: _ch,
    disabled: _d,
    "data-disabled": _dd,
    style,
    ...buttonRest
  } = props;

  void _v;
  void _s;
  void _il;
  void _ir;
  void _fw;
  void _c;
  void _ch;
  void _d;
  void _dd;

  return (
    <button
      type={type}
      disabled={isDisabled}
      data-disabled={isDisabled ? "true" : undefined}
      data-neopop-variant={variant}
      style={{ ...VARIANT_VARS[variant], ...style }}
      className={sharedClasses}
      {...buttonRest}
    >
      {content}
    </button>
  );
}

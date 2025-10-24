import * as React from "react";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "icon";
};

export const Button = React.forwardRef<HTMLButtonElement, Props>(
  ({ className = "", variant = "default", size = "default", ...props }, ref) => {
    const variantCls = variant === "outline"
      ? "border border-gray-300 bg-white hover:bg-gray-50"
      : variant === "ghost"
      ? "bg-transparent hover:bg-gray-100"
      : "bg-black text-white hover:opacity-90";
    const sizeCls = size === "icon" ? "p-2 rounded-full" : "px-4 py-2 rounded-md";
    return <button ref={ref} className={`${variantCls} ${sizeCls} ${className}`} {...props} />;
  }
);
Button.displayName = "Button";
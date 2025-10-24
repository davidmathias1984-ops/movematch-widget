import * as React from "react";

type GroupContext = {
  name: string;
  value?: string;
  onChange?: (v: string) => void;
};
const Ctx = React.createContext<GroupContext | null>(null);

export function RadioGroup({
  value,
  onValueChange,
  className = "",
  children,
}: {
  value?: string;
  onValueChange?: (v: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const name = React.useId();
  return (
    <Ctx.Provider value={{ name, value, onChange: onValueChange }}>
      <div className={className}>{children}</div>
    </Ctx.Provider>
  );
}

export function RadioGroupItem({
  value,
  id,
}: {
  value: string;
  id?: string;
}) {
  const ctx = React.useContext(Ctx);
  if (!ctx) return null;
  const checked = ctx.value === value;
  return (
    <input
      type="radio"
      id={id}
      name={ctx.name}
      value={value}
      checked={checked}
      onChange={() => ctx.onChange && ctx.onChange(value)}
      className="h-4 w-4"
    />
  );
}
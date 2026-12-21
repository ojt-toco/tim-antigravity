import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";

export default function PasswordInput({
  leftIcon: LeftIcon = null,
  className = "",
  ...inputProps
}) {
  const [showPassword, setShowPassword] = useState(false);
  const toggleLabel = showPassword
    ? "Sembunyikan password"
    : "Tampilkan password";

  const paddingLeft = LeftIcon ? "pl-9" : "pl-3.5";

  return (
    <div className="relative">
      {LeftIcon && (
        <LeftIcon className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs text-zinc-400" />
      )}
      <input
        {...inputProps}
        type={showPassword ? "text" : "password"}
        className={`w-full rounded-lg border border-zinc-200 py-2.5 pr-10 ${paddingLeft} text-sm text-zinc-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft ${className}`}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={toggleLabel}
        title={toggleLabel}
        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded p-0.5 text-zinc-400 transition-colors hover:text-zinc-700 focus:outline-none focus-visible:text-zinc-900"
      >
        {showPassword ? (
          <FaEyeSlash className="text-sm" />
        ) : (
          <FaEye className="text-sm" />
        )}
      </button>
    </div>
  );
}

import { useEffect, useState } from "react";

const CopyButton = ({ text, label, className = "" }) => {
  const [result, setResult] = useState("");

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(""), 1800);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setResult("Copied");
    } catch {
      setResult("Could not copy");
    }
  };

  return (
    <button type="button" onClick={copy} className={`cursor-pointer ${className}`}>
      <span aria-live="polite">{result || label}</span>
    </button>
  );
};

export default CopyButton;

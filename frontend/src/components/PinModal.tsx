import { useState, useRef, useEffect } from "react";

interface PinModalProps {
  onVerify: (pin: string) => Promise<boolean>;
  onCancel: () => void;
  title?: string;
}

export const PinModal = ({ onVerify, onCancel, title = "Enter 4-Digit PIN" }: PinModalProps) => {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [error, setError] = useState("");
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newPin = [...pin];
    newPin[index] = value.slice(-1);
    setPin(newPin);
    setError("");

    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newPin.every((p) => p)) {
      handleSubmit(newPin.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (pinValue?: string) => {
    const pinStr = pinValue || pin.join("");
    if (pinStr.length !== 4) {
      setError("PIN must be 4 digits");
      return;
    }
    const isValid = await onVerify(pinStr);
    if (!isValid) {
      setError("Incorrect PIN");
      setPin(["", "", "", ""]);
      inputRefs.current[0]?.focus();
    }
  };

  return (
    <div className="pin-modal-overlay" onClick={onCancel}>
      <div className="pin-modal" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <div className="pin-inputs">
          {pin.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="pin-digit"
            />
          ))}
        </div>
        {error && <p className="pin-error">{error}</p>}
        <div className="pin-actions">
          <button type="button" onClick={onCancel} className="secondary">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};


import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { isKeyboardComposing } from "@/shared/utility/keyboard";

type MemberSearchInput = {
  pending: boolean;
  onCompositionStart: () => void;
  onCompositionEnd: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

export function useMemberSearchInput(
  value: string,
  activeKeyword: string,
  submit: (keyword: string) => void,
): MemberSearchInput {
  const [composing, setComposing] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const keyword = value.trim();
  const pending = keyword !== activeKeyword;

  useEffect(() => {
    if (composing || !pending) return;
    timerRef.current = setTimeout(() => {
      submit(keyword);
    }, 250);
    return () => {
      clearTimeout(timerRef.current);
    };
  }, [composing, keyword, pending, submit]);

  return {
    pending: pending || composing,
    onCompositionStart: () => {
      setComposing(true);
    },
    onCompositionEnd: () => {
      setComposing(false);
    },
    onKeyDown: (event) => {
      if (composing || event.key !== "Enter" || isKeyboardComposing(event.nativeEvent)) return;
      clearTimeout(timerRef.current);
      submit(keyword);
    },
  };
}

// src/modules/Identity/hooks/Forms/useLoginForm.ts
import { useState } from "react";
import { identityApi } from "../../api/identityApi";
import { useAuth } from "../../context/AuthContext";

export const useLoginForm = (onSuccess?: () => void) => {
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ترفند شبیه‌سازی ثبت فرم مخفی برای مرورگر
  const simulateBrowserFormSubmit = (username: string, pass: string) => {
    // از iframe استفاده می‌کنیم تا صفحه اصلی رفرش/ناوبری نشود
    const iframe = document.createElement('iframe');
    iframe.name = 'hidden_iframe';
    iframe.style.display = 'none';
    document.body.appendChild(iframe);

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = window.location.href; // یک URL ساختگی
    form.target = 'hidden_iframe'; // فرم در پس‌زمینه سابمیت می‌شود
    form.style.display = 'none';

    const usernameInput = document.createElement('input');
    usernameInput.type = 'text';
    usernameInput.name = 'username';
    usernameInput.value = username;
    form.appendChild(usernameInput);

    const passwordInput = document.createElement('input');
    passwordInput.type = 'password';
    passwordInput.name = 'password';
    passwordInput.value = pass;
    form.appendChild(passwordInput);

    document.body.appendChild(form);
    form.submit();

    // پاکسازی بعد از اتمام کار
    setTimeout(() => {
      document.body.removeChild(form);
      document.body.removeChild(iframe);
    }, 1000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);

      const res = await identityApi.login({
        userIdentifier: identifier,
        password,
      });

      // ۱. لاگین در اپلیکیشن (ذخیره توکن و استیت)
      await login(res);
      
      // ۲. به مرورگر می‌فهمانیم که یک فرم لاگین با موفقیت سابمیت شد
      simulateBrowserFormSubmit(identifier, password);

      // ۳. تاخیر کوچک (۵۰۰ میلی‌ثانیه) تا مرورگر پیشنهاد ذخیره رمز را نشان دهد
      setTimeout(() => {
        onSuccess?.();
      }, 500);

    } catch (err: any) {
      console.error("Login error:", err);
      setError(err?.response?.data?.message || err?.response?.data || "ورود ناموفق بود");
    } finally {
      setLoading(false);
    }
  };

  return {
    identifier,
    password,
    loading,
    error,
    setIdentifier,
    setPassword,
    handleSubmit,
  };
};
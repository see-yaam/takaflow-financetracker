import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { toast } from "sonner";
import CurrencyDoodles from "@/components/CurrencyDoodles";
import { mapSupabaseError } from "@/lib/supabaseErrors";
import { forgotPasswordSchema, resetPasswordSchema } from "@/lib/validations";
import { authRedirectUrl } from "@/lib/authRedirect";
import { Mail, ArrowLeft, KeyRound, Lock, Eye, EyeOff, RefreshCw } from "lucide-react";

type Step = "email" | "reset";

export default function ForgotPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const prefilledEmail = (location.state as { email?: string })?.email || "";

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(prefilledEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === "reset" && resendTimer > 0) {
      timer = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    } else if (resendTimer === 0) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [step, resendTimer]);

  // Step 1: Send Reset OTP Code
  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const cleanEmail = email.trim().toLowerCase();
    const parsed = forgotPasswordSchema.safeParse({ email: cleanEmail });
    if (!parsed.success) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: authRedirectUrl("/reset-password"),
      });
      if (error) throw error;
      toast.success("6-digit reset code sent to your email!");
      setStep("reset");
      setResendTimer(60);
      setCanResend(false);
    } catch (err) {
      toast.error(mapSupabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendCode = async () => {
    if (!canResend || loading) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: authRedirectUrl("/reset-password"),
      });
      if (error) throw error;
      toast.success("New verification code sent!");
      setResendTimer(60);
      setCanResend(false);
      setOtp("");
    } catch (err) {
      toast.error(mapSupabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP & Update Password
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (otp.length !== 6) {
      toast.error("Please enter the complete 6-digit code.");
      return;
    }
    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || "Invalid password format.");
      return;
    }

    setLoading(true);
    try {
      // 1. Verify OTP with type 'recovery'
      const { error: otpError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: otp,
        type: "recovery",
      });
      if (otpError) throw otpError;

      // 2. Set new password
      const { error: updateError } = await supabase.auth.updateUser({
        password: parsed.data.password,
      });
      if (updateError) throw updateError;

      // 3. Clear temporary recovery session so user signs in cleanly
      await supabase.auth.signOut({ scope: "local" });

      toast.success("Password reset successfully! Please sign in with your new password.");
      navigate("/login", { state: { email: email.trim().toLowerCase() } });
    } catch (err) {
      toast.error(mapSupabaseError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background relative overflow-hidden px-4 py-8">
      <CurrencyDoodles />

      <div className="w-full max-w-md relative z-10 mb-4">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>
      </div>

      <div
        className="vault-card p-6 sm:p-8 w-full max-w-md relative z-10"
        style={{
          border: "1px solid rgba(57, 255, 20, 0.25)",
          boxShadow: "0 0 50px rgba(57, 255, 20, 0.08)",
        }}
      >
        <div className="mb-6 text-center">
          <Link to="/" className="inline-block hover:opacity-90 transition-opacity">
            <h1 className="text-3xl font-bold tracking-tighter text-foreground flex items-center justify-center gap-2">
              <span className="h-8 w-8 rounded-lg bg-primary/20 text-primary font-bold flex items-center justify-center text-lg shadow-[0_0_12px_rgba(57,255,20,0.3)]">
                ৳
              </span>
              TakaFlow
            </h1>
          </Link>
          <p className="text-muted-foreground mt-2 text-xs">
            {step === "email" ? "Recover access to your financial vault" : "Set a new password for your vault"}
          </p>
        </div>

        {/* STEP 1: EMAIL */}
        {step === "email" && (
          <form onSubmit={handleSendResetCode} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email" className="text-xs font-semibold flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-primary" /> Your Vault Email
              </Label>
              <Input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
                required
                autoFocus
                className="bg-secondary border-border min-h-[46px] rounded-xl"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Enter your registered email and we'll send you a 6-digit recovery code.
              </p>
            </div>

            <Button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full min-h-[50px] bg-primary text-primary-foreground font-bold hover:bg-primary/90 shadow-[0_0_20px_rgba(57,255,20,0.25)] rounded-xl mt-2 flex items-center justify-center gap-2"
            >
              {loading ? "Sending Code..." : "Send 6-Digit Code →"}
            </Button>

            <p className="text-center text-xs text-muted-foreground mt-4 pt-4 border-t border-border/50">
              Remember your password?{" "}
              <Link to="/login" className="text-primary hover:underline font-semibold">
                Sign in here
              </Link>
            </p>
          </form>
        )}

        {/* STEP 2: OTP + NEW PASSWORD */}
        {step === "reset" && (
          <div>
            <div className="mb-4 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary border border-border text-xs text-muted-foreground">
                <span>Code sent to:</span>
                <span className="font-semibold text-foreground">{email}</span>
                <button
                  type="button"
                  onClick={() => setStep("email")}
                  className="text-primary hover:underline ml-1"
                >
                  Edit
                </button>
              </div>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4">
              {/* 6-Digit OTP */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center justify-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-primary" /> 6-Digit Reset Code
                </Label>
                <div className="flex justify-center my-2">
                  <InputOTP
                    maxLength={6}
                    value={otp}
                    onChange={(val) => setOtp(val)}
                    autoFocus
                  >
                    <InputOTPGroup className="gap-1.5 sm:gap-2">
                      <InputOTPSlot index={0} className="w-10 sm:w-11 h-12 text-lg font-bold bg-secondary border-border" />
                      <InputOTPSlot index={1} className="w-10 sm:w-11 h-12 text-lg font-bold bg-secondary border-border" />
                      <InputOTPSlot index={2} className="w-10 sm:w-11 h-12 text-lg font-bold bg-secondary border-border" />
                      <InputOTPSlot index={3} className="w-10 sm:w-11 h-12 text-lg font-bold bg-secondary border-border" />
                      <InputOTPSlot index={4} className="w-10 sm:w-11 h-12 text-lg font-bold bg-secondary border-border" />
                      <InputOTPSlot index={5} className="w-10 sm:w-11 h-12 text-lg font-bold bg-secondary border-border" />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
              </div>

              {/* Resend Code */}
              <div className="flex items-center justify-center text-xs text-muted-foreground gap-1">
                {canResend ? (
                  <button
                    type="button"
                    onClick={handleResendCode}
                    disabled={loading}
                    className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                  >
                    <RefreshCw className="h-3 w-3" /> Resend Code
                  </button>
                ) : (
                  <span>Resend in <strong className="text-foreground">{resendTimer}s</strong></span>
                )}
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <Label htmlFor="reset-new-password" className="text-xs font-semibold flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-primary" /> New Password
                </Label>
                <div className="relative">
                  <Input
                    id="reset-new-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="bg-secondary border-border min-h-[46px] pr-10 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div className="space-y-1.5">
                <Label htmlFor="reset-confirm-password" className="text-xs font-semibold flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-primary" /> Confirm New Password
                </Label>
                <div className="relative">
                  <Input
                    id="reset-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Type password again"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="bg-secondary border-border min-h-[46px] pr-10 rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {password && confirmPassword && (
                  <p className={`text-[11px] mt-1 font-medium ${password === confirmPassword ? "text-primary" : "text-destructive"}`}>
                    {password === confirmPassword ? "✓ Passwords match" : "✕ Passwords do not match"}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading || otp.length !== 6 || password.length < 6 || password !== confirmPassword}
                className="w-full min-h-[50px] bg-primary text-primary-foreground font-bold hover:bg-primary/90 shadow-[0_0_20px_rgba(57,255,20,0.25)] rounded-xl mt-3 flex items-center justify-center gap-2"
              >
                {loading ? "Resetting Password..." : "Update Password & Go to Login →"}
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

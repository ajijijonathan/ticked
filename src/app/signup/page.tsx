import { AuthForm } from "@/components/AuthForm";
import { getEnabledOAuthProviders } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign Up — Ticked",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ oauth_error?: string; provider?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthForm
      mode="signup"
      oauthError={params.oauth_error}
      oauthProvider={params.provider}
      enabledProviders={getEnabledOAuthProviders()}
    />
  );
}

import { AuthForm } from "@/components/AuthForm";
import { getEnabledOAuthProviders } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign In — Ticked",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ oauth_error?: string; provider?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthForm
      mode="login"
      oauthError={params.oauth_error}
      oauthProvider={params.provider}
      enabledProviders={getEnabledOAuthProviders()}
    />
  );
}

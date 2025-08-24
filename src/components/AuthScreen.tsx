import { useState, useEffect } from 'react';
import { Fingerprint, Shield, AlertCircle, Loader2, Lock, Sparkles } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';

export function AuthScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [support, setSupport] = useState({ webauthn: false, platform: false });

  const { login, setupPasskey, checkSupport, credentialId, authMethod } = useAuthStore();

  // Check if passkey is already set up
  const isPasskeySetup = authMethod === 'passkey' && credentialId;

  useEffect(() => {
    const initSupport = async () => {
      const supportStatus = await checkSupport();
      setSupport(supportStatus);
    };
    initSupport();
  }, [checkSupport]);

  const handlePasskeyAuth = async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (isPasskeySetup) {
        await login('passkey', credentialId);
      } else {
        await setupPasskey();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordFallback = () => {
    setError('Password authentication will be available in the next phase');
  };

  if (!support.webauthn) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-red-100 p-8">
            <div className="text-center">
              <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Browser Not Supported
              </h2>
              <p className="text-gray-600 leading-relaxed">
                Your browser doesn't support WebAuthn. Please use a modern browser like Chrome, Firefox, Safari, or Edge.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-indigo-400/20 to-cyan-400/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="max-w-md w-full mx-4 relative z-10">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/20 overflow-hidden">
          {/* Header */}
          <div className="px-8 pt-8 pb-6 text-center">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg">
              {isPasskeySetup ? (
                <Lock className="w-8 h-8 text-white" />
              ) : (
                <Shield className="w-8 h-8 text-white" />
              )}
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-3">
              {isPasskeySetup ? 'Welcome Back' : 'Setup Your Todo App'}
            </h2>
            <p className="text-gray-600 leading-relaxed">
              {isPasskeySetup
                ? 'Use your biometric authentication to securely access your tasks'
                : 'Set up biometric authentication to secure your tasks'
              }
            </p>
          </div>

          {/* Main content */}
          <div className="px-8 pb-8 space-y-4">
            {support.platform && (
              <button
                onClick={handlePasskeyAuth}
                disabled={isLoading}
                className="group relative w-full flex items-center justify-center py-4 px-6 border border-transparent text-base font-semibold rounded-xl text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl"
              >
                <span className="flex items-center">
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                  ) : (
                    <Fingerprint className="w-5 h-5 mr-3" />
                  )}
                  {isLoading
                    ? 'Authenticating...'
                    : isPasskeySetup
                      ? 'Sign In with Passkey'
                      : 'Set Up Passkey'
                  }
                </span>
                {!isLoading && (
                  <Sparkles className="w-4 h-4 ml-2 opacity-70" />
                )}
              </button>
            )}

            {!support.platform && (
              <div className="p-4 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center mr-3">
                    <AlertCircle className="w-5 h-5 text-yellow-700" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-yellow-800 mb-1">
                      Platform Authenticator Unavailable
                    </p>
                    <p className="text-xs text-yellow-700">
                      Touch ID, Face ID, or Windows Hello not detected on this device
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white/80 text-gray-500 font-medium">or</span>
              </div>
            </div>

            <button
              onClick={handlePasswordFallback}
              className="w-full flex items-center justify-center py-3 px-4 border border-gray-200 text-sm font-medium rounded-xl text-gray-700 bg-white/60 hover:bg-white/80 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-200 hover:shadow-md"
            >
              Use Password Instead
            </button>

            {error && (
              <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-xl p-4 animate-in slide-in-from-top-2 duration-300">
                <div className="flex items-start">
                  <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-red-800 mb-1">Authentication Error</p>
                    <p className="text-xs text-red-700">{error}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-8 py-6 bg-gray-50/50 border-t border-gray-100">
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Shield className="w-4 h-4 text-green-600 mr-2" />
                <span className="text-xs font-medium text-green-700">Privacy First</span>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">
                Your data is encrypted and stored locally on your device. No information is sent to external servers.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
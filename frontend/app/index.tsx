import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { router, Stack } from 'expo-router';
import {
  View,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { login, fetchStudentData } from '@/lib/api';
import {
  storeToken,
  initializeAuth,
  isAuthenticated,
  removeToken,
  getBypassAutoLogin,
  setBypassAutoLogin,
  setJustLoggedIn,
} from '@/lib/auth';
import { storeUserId } from '@/lib/userSession';

import MaskInput from 'react-native-mask-input';
import { useColorScheme } from 'nativewind';

export default function LoginScreen() {
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const logoSource = isDark
    ? require('@/assets/logo_fatec_br.png')
    : require('@/assets/logo_fatec_cor.png');

  useEffect(() => {
    const checkStoredSession = async () => {
      if (getBypassAutoLogin()) {
        setBypassAutoLogin(false);
        setAuthChecking(false);
        return;
      }
      try {
        await initializeAuth();
        const tokenExists = await isAuthenticated();
        if (!tokenExists) {
          setAuthChecking(false);
          return;
        }
        await fetchStudentData();
        router.replace('/dashboard');
      } catch (error: any) {
        const tokenExists = await isAuthenticated();
        // If there's an active token but the error is a network error (status 0), let the user access the dashboard
        if (tokenExists && error?.status === 0) {
          if (__DEV__) console.log('📶 [OFFLINE] Token detectado, mas servidor inacessível. Acessando com cache.');
          router.replace('/dashboard');
          return;
        }

        // lib/api.ts normaliza erros do axios via interceptor:
        // AxiosError.response.status → ApiError.status (topo do objeto).
        // Usar error?.status (não error?.response?.status) é correto aqui.
        if (error?.status === 401) {
          await removeToken();
        }
      } finally {
        setAuthChecking(false);
      }
    };
    checkStoredSession();
  }, []);

  const handleLogin = async () => {
    if (__DEV__) console.log('🔐 [LOGIN] Iniciando processo de login...');

    // Validação básica
    if (!cpf || !senha) {
      Alert.alert('Erro', 'Preencha CPF e senha');
      return;
    }

    // Remove formatação do CPF (mantém apenas números)
    const cpfLimpo = cpf.replace(/\D/g, '');

    if (cpfLimpo.length !== 11) {
      Alert.alert('Erro', 'CPF deve ter 11 dígitos');
      return;
    }

    setLoading(true);

    try {
      // Chama a API de login
      const response = await login(cpfLimpo, senha);

      // Verifica se recebeu o token
      if (!response.token) {
        throw new Error('Token não recebido do servidor');
      }

      // Armazena o token e userId, e redireciona
      await storeToken(response.token);
      if (response.user?.id) {
        await storeUserId(response.user.id);
      }
      setJustLoggedIn(true);
      router.replace('/dashboard');
    } catch (error: any) {
      if (__DEV__) console.error('❌ [LOGIN] Erro durante o login:', error);

      let errorMessage = 'Erro ao fazer login. Tente novamente.';

      if (error.message) {
        errorMessage = error.message;
      }

      // lib/api.ts normaliza erros do axios: ApiError.status === error.response.status
      // Não usar error.response?.status aqui — o interceptor já expõe em error.status
      if (error.status === 401) {
        errorMessage = 'CPF ou senha inválidos';
      } else if (error.status === 0) {
        errorMessage = 'Erro de conexão. Verifique sua internet e se o servidor está rodando.';
      }

      Alert.alert('Erro no Login', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleMicrosoftLogin = () => {
    // Aqui você integraria com Azure AD / Microsoft Identity
    alert('Login com Microsoft em desenvolvimento');
  };

  if (authChecking) {
    return (
      <>
        <Stack.Screen options={{ title: 'Login', headerShown: false }} />
        <View className="flex-1 items-center justify-center bg-background">
          <ActivityIndicator size="large" color="#B20000" />
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Login', headerShown: false }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center gap-6 p-6">
          {/* Logo ou Título */}
          <View className="items-center">
            <Image
              source={logoSource}
              style={{ width: 150, height: 84 }}
              resizeMode="contain"
            />
            <Text className="text-md text-muted-foreground">Sistema Acadêmico</Text>
          </View>

          {/* Formulário */}
          <View className="w-full max-w-sm gap-4">
            {/* CPF com máscara */}
            <View className="gap-2">
              <Label nativeID="cpf">CPF</Label>
              <MaskInput
                value={cpf}
                onChangeText={(masked, unmasked) => setCpf(masked)}
                mask={[
                  /\d/,
                  /\d/,
                  /\d/,
                  '.',
                  /\d/,
                  /\d/,
                  /\d/,
                  '.',
                  /\d/,
                  /\d/,
                  /\d/,
                  '-',
                  /\d/,
                  /\d/,
                ]}
                keyboardType="numeric"
                placeholder="000.000.000-00"
                className="h-12 border border-input bg-background px-3 text-foreground"
                style={{ fontSize: 16 }}
              />
            </View>

            {/* Senha */}
            <View className="gap-2">
              <Label nativeID="senha">Senha</Label>
              <Input
                placeholder="••••••••"
                secureTextEntry
                value={senha}
                onChangeText={setSenha}
                className="h-12"
              />
            </View>

            {/* Botão Entrar */}
            <Button onPress={handleLogin} className="mt-4 h-12 w-full" disabled={loading}>
              {loading ? (
                <View className="flex-row items-center gap-2">
                  <ActivityIndicator color="white" />
                  <Text className="text-lg font-medium text-white">Entrando...</Text>
                </View>
              ) : (
                <Text className="text-lg font-medium">Entrar</Text>
              )}
            </Button>

            {/* Separador */}
            <View className="my-2 flex-row items-center gap-2">
              <View className="h-px flex-1 bg-border" />
              <Text className="text-muted-foreground">ou</Text>
              <View className="h-px flex-1 bg-border" />
            </View>

            {/* Login com Microsoft */}
            <Button
              variant="outline"
              onPress={handleMicrosoftLogin}
              className="h-12 w-full flex-row items-center justify-center gap-2 border-[#5E5E5E]">
              <Image source={require('@/assets/images/ms-login-logo.png')} className="h-6 w-6" />
              <Text className="font-segoe font-bold text-[#5E5E5E]">Entrar com Microsoft</Text>
            </Button>
          </View>

          {/* Rodapé */}
          <Text className="mt-8 text-xs text-muted-foreground">
            © {new Date().getFullYear()} Fatec - Todos os direitos reservados
          </Text>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

import {
  View,
  Text,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertCircle, LogOut, Fingerprint, Sun, Moon, Smartphone } from 'lucide-react-native';
import { router } from 'expo-router';
import { useStudent } from '@/hooks/useStudent';
import { useTopBar } from '@/lib/topBarContext';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { CourseProgress } from '@/components/profile/CourseProgress';
import { AcademicSummary } from '@/components/profile/AcademicSummary';
import { InstitutionalInfo } from '@/components/profile/InstitutionalInfo';
import { useCallback, useState, useEffect } from 'react';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { useQueryClient } from '@tanstack/react-query';
import { Student } from '@/types/student';
import { getToken, removeToken } from '@/lib/auth';
import { getSavedPushTokenId, deleteTokenFromBackend } from '@/lib/notifications';
import { Switch } from '@/components/ui/switch';
import { useThemePreference } from '@/lib/themePreferenceContext';
import { useColorScheme } from 'nativewind';
import { isBiometricAvailable, isEnabled, setEnabled, authenticate } from '@/lib/biometric';
import { colors } from '@/lib/colors';

export default function PerfilScreen() {
  useTopBar({ title: 'Perfil', subtitle: 'Sua conta e preferências', isNested: true });
  const { student, loading, error, refetch } = useStudent();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const { colorScheme } = useColorScheme();
  const scheme = colorScheme ?? 'light';
  const { themePreference, setThemePreference } = useThemePreference();
  const [bioSupported, setBioSupported] = useState(false);
  const [bioActive, setBioActive] = useState(false);

  useEffect(() => {
    const checkBioSupport = async () => {
      const supported = await isBiometricAvailable();
      setBioSupported(supported);
      if (supported) {
        const active = await isEnabled();
        setBioActive(active);
      }
    };
    checkBioSupport();
  }, []);

  const handleBioToggle = async (checked: boolean) => {
    if (checked) {
      const { success } = await authenticate('Confirme sua identidade para ativar a biometria');
      if (success) {
        await setEnabled(true);
        setBioActive(true);
      } else {
        Alert.alert('Erro', 'Não foi possível autenticar a biometria.');
      }
    } else {
      await setEnabled(false);
      setBioActive(false);
    }
  };

  const onRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleEditPhoto = async () => {
    // No web não existe câmera/galeria nem action sheet (Alert.alert ignora os
    // botões no react-native-web). Abrimos direto o seletor de arquivos do PC.
    if (Platform.OS === 'web') {
      pickImage(false);
      return;
    }

    Alert.alert('Alterar Foto de Perfil', 'Escolha uma opção', [
      {
        text: 'Tirar Foto',
        onPress: () => pickImage(true),
      },
      {
        text: 'Escolher da Galeria',
        onPress: () => pickImage(false),
      },
      {
        text: 'Cancelar',
        style: 'cancel',
      },
    ]);
  };

  const pickImage = async (useCamera: boolean) => {
    try {
      let result;
      if (useCamera) {
        const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
        if (permissionResult.granted === false) {
          Alert.alert('Permissão necessária', 'É necessário permitir o acesso à câmera.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      } else {
        const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (permissionResult.granted === false) {
          Alert.alert('Permissão necessária', 'É necessário permitir o acesso à galeria.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      }

      if (!result.canceled) {
        uploadImage(result.assets[0]);
      }
    } catch (error) {
      console.error('Erro ao selecionar imagem:', error);
      Alert.alert('Erro', 'Não foi possível selecionar a imagem.');
    }
  };

  const uploadImage = async (asset: ImagePicker.ImagePickerAsset) => {
    if (!asset.uri) return;

    setUploading(true);
    try {
      const token = await getToken();

      if (!token) {
        Alert.alert('Erro', 'Você precisa estar logado para alterar a foto.');
        return;
      }

      const formData = new FormData();
      const fileName = asset.fileName || `photo-${Date.now()}.jpg`;

      if (Platform.OS === 'web') {
        // No navegador o FormData exige um Blob/File real — o shape
        // { uri, name, type } do React Native viraria "[object Object]".
        const blob = await (await fetch(asset.uri)).blob();
        formData.append('photo', blob, fileName);
      } else {
        // @ts-ignore - React Native FormData expects specific object structure
        formData.append('photo', {
          uri: asset.uri,
          name: fileName,
          type: asset.mimeType || 'image/jpeg',
        });
      }

      // Use the environment variable or fallback to localhost (for emulator)
      // If testing on physical device, replace localhost with your machine's IP
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      const { data } = await axios.post<{ fotoPerfil: string }>(
        `${API_URL}/api/upload/avatar`,
        formData,
        {
          headers: {
            // No web NÃO definimos Content-Type: o navegador precisa gerar o
            // boundary do multipart automaticamente. No nativo mantemos o header.
            ...(Platform.OS === 'web' ? {} : { 'Content-Type': 'multipart/form-data' }),
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Atualiza o cache da query direto com a URL retornada pelo upload.
      // Mais confiável que refetch(): no web o GET /api/student pode vir do
      // cache HTTP do navegador e devolver a foto antiga.
      if (data?.fotoPerfil) {
        queryClient.setQueryData<Student>(['student'], (old) =>
          old ? { ...old, profilePhoto: data.fotoPerfil } : old
        );
      }

      Alert.alert('Sucesso', 'Foto de perfil atualizada!');
    } catch (error) {
      console.error('Erro no upload:', error);
      Alert.alert('Erro', 'Falha ao enviar a foto. Tente novamente.');
    } finally {
      setUploading(false);
    }
  };

  if (loading && !student) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors[scheme].primary} />
      </View>
    );
  }

  if (error && !student) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <AlertCircle
          className="mb-4 text-destructive"
          size={48}
          color={colors[scheme].destructive}
        />
        <Text className="mb-2 text-xl font-bold text-foreground">Erro ao carregar perfil</Text>
        <Text className="mb-6 text-center text-muted-foreground">
          {error.message || 'Não foi possível carregar seus dados.'}
        </Text>
        <Pressable
          onPress={refetch}
          className="min-h-[44px] items-center justify-center rounded-xl bg-primary px-6 py-3">
          <Text className="font-bold text-white">Tentar Novamente</Text>
        </Pressable>
      </View>
    );
  }

  if (!student) return null;

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {uploading && (
        <View className="absolute z-50 h-full w-full items-center justify-center bg-black/50">
          <ActivityIndicator size="large" color={colors[scheme].primary} />
          <Text className="mt-4 font-bold text-white">Enviando foto...</Text>
        </View>
      )}

      <ScrollView
        contentContainerClassName="pb-24"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={onRefresh}
            colors={[colors[scheme].primary]}
          />
        }>
        <View className="mx-auto w-full max-w-7xl px-6 py-6">
          {/* Cabeçalho do Perfil */}
          <ProfileHeader student={student} onEditPhoto={handleEditPhoto} />

          {/* Grid Responsivo: Coluna Única no Mobile / Duas Colunas no Desktop */}
          <View className="mt-2 flex-col gap-6 md:flex-row">
            {/* Coluna Esquerda - Informações Institucionais & Preferências */}
            <View className="w-full flex-col gap-6 md:w-[38%]">
              <InstitutionalInfo student={student} />

              {/* Preferências e Segurança */}
              <View className="rounded-3xl border border-border/40 bg-card p-6 shadow-sm">
                <Text className="mb-5 text-lg font-bold text-foreground">
                  Preferências e Segurança
                </Text>

                <View className="gap-6">
                  {/* Biometria (se suportado pelo hardware) */}
                  {bioSupported && (
                    <View className="flex-row items-center justify-between">
                      <View className="mr-4 flex-1 flex-row items-start">
                        <View className="mr-3 mt-0.5 h-8 w-8 items-center justify-center rounded-full bg-muted">
                          <Fingerprint size={16} color={colors[scheme].mutedForeground} />
                        </View>
                        <View className="flex-1">
                          <Text className="text-base font-semibold leading-tight text-foreground">
                            Login Biométrico
                          </Text>
                          <Text className="mt-0.5 text-xs text-muted-foreground">
                            Acessar o aplicativo usando Face ID ou impressão digital.
                          </Text>
                        </View>
                      </View>
                      <Switch checked={bioActive} onCheckedChange={handleBioToggle} />
                    </View>
                  )}

                  {/* Separador se biometria for suportada */}
                  {bioSupported && <View className="h-px w-full bg-border/40" />}

                  {/* Preferência de Tema */}
                  <View className="gap-3">
                    <View className="flex-row items-start">
                      <View className="mr-3 mt-0.5 h-8 w-8 items-center justify-center rounded-full bg-muted">
                        {themePreference === 'light' ? (
                          <Sun size={16} color={colors[scheme].mutedForeground} />
                        ) : themePreference === 'dark' ? (
                          <Moon size={16} color={colors[scheme].mutedForeground} />
                        ) : (
                          <Smartphone size={16} color={colors[scheme].mutedForeground} />
                        )}
                      </View>
                      <View className="flex-1">
                        <Text className="text-base font-semibold leading-tight text-foreground">
                          Tema do Aplicativo
                        </Text>
                        <Text className="mt-0.5 text-xs text-muted-foreground">
                          Escolha como o aplicativo deve ser exibido.
                        </Text>
                      </View>
                    </View>

                    {/* Segmented Control para seleção do tema */}
                    <View className="w-full flex-row rounded-xl bg-muted/60 p-1">
                      <Pressable
                        onPress={() => setThemePreference('light')}
                        className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-lg py-2.5 active:opacity-75 ${
                          themePreference === 'light'
                            ? 'border border-border/10 bg-card shadow-sm'
                            : ''
                        }`}>
                        <Sun
                          size={14}
                          color={
                            themePreference === 'light'
                              ? colors[scheme].primary
                              : colors[scheme].mutedForeground
                          }
                        />
                        <Text
                          className={`text-xs font-bold ${
                            themePreference === 'light' ? 'text-primary' : 'text-muted-foreground'
                          }`}>
                          Claro
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setThemePreference('dark')}
                        className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-lg py-2.5 active:opacity-75 ${
                          themePreference === 'dark'
                            ? 'border border-border/10 bg-card shadow-sm'
                            : ''
                        }`}>
                        <Moon
                          size={14}
                          color={
                            themePreference === 'dark'
                              ? colors[scheme].primary
                              : colors[scheme].mutedForeground
                          }
                        />
                        <Text
                          className={`text-xs font-bold ${
                            themePreference === 'dark' ? 'text-primary' : 'text-muted-foreground'
                          }`}>
                          Escuro
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setThemePreference('system')}
                        className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-lg py-2.5 active:opacity-75 ${
                          themePreference === 'system'
                            ? 'border border-border/10 bg-card shadow-sm'
                            : ''
                        }`}>
                        <Smartphone
                          size={14}
                          color={
                            themePreference === 'system'
                              ? colors[scheme].primary
                              : colors[scheme].mutedForeground
                          }
                        />
                        <Text
                          className={`text-xs font-bold ${
                            themePreference === 'system' ? 'text-primary' : 'text-muted-foreground'
                          }`}>
                          Automático
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Coluna Direita - Visão Geral Acadêmica & Progresso */}
            <View className="w-full flex-col gap-6 md:w-[62%]">
              <AcademicSummary student={student} />
              <CourseProgress progress={student.courseProgress} />
            </View>
          </View>
        </View>
        {/* Botão Sair */}
        {Platform.OS !== 'web' && (
          <Pressable
            onPress={async () => {
              const pushTokenId = await getSavedPushTokenId();
              if (pushTokenId) {
                await deleteTokenFromBackend(pushTokenId);
              }
              await removeToken();
              router.replace('/');
            }}
            className="mb-8 min-h-[44px] w-full flex-row items-center justify-center rounded-2xl bg-destructive/10 p-4 md:mb-0">
            <LogOut size={20} color={colors[scheme].destructive} />
            <Text className="ml-2 font-bold text-destructive">Sair do Aplicativo</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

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
      const formData = new FormData();

      // @ts-ignore - React Native FormData expects specific object structure
      formData.append('photo', {
        uri: asset.uri,
        name: asset.fileName || 'photo.jpg',
        type: asset.mimeType || 'image/jpeg',
      });

      const token = await getToken();

      if (!token) {
        Alert.alert('Erro', 'Você precisa estar logado para alterar a foto.');
        return;
      }

      // Use the environment variable or fallback to localhost (for emulator)
      // If testing on physical device, replace localhost with your machine's IP
      const API_URL = process.env.EXPO_PUBLIC_API_URL;

      await axios.post(`${API_URL}/api/upload/avatar`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });

      Alert.alert('Sucesso', 'Foto de perfil atualizada!');
      refetch(); // Reload student data to show new photo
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
        <AlertCircle className="mb-4 text-destructive" size={48} color={colors[scheme].destructive} />
        <Text className="mb-2 text-xl font-bold text-foreground">Erro ao carregar perfil</Text>
        <Text className="mb-6 text-center text-muted-foreground">
          {error.message || 'Não foi possível carregar seus dados.'}
        </Text>
        <Pressable onPress={refetch} className="min-h-[44px] rounded-xl bg-primary px-6 py-3 justify-center items-center">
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
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={[colors[scheme].primary]} />
        }>
        
        <View className="w-full max-w-7xl mx-auto px-6 py-6">
          {/* Cabeçalho do Perfil */}
          <ProfileHeader student={student} onEditPhoto={handleEditPhoto} />
          
          {/* Grid Responsivo: Coluna Única no Mobile / Duas Colunas no Desktop */}
          <View className="flex-col md:flex-row gap-6 mt-2">
            
            {/* Coluna Esquerda - Informações Institucionais & Preferências */}
            <View className="w-full md:w-[38%] flex-col gap-6">
              <InstitutionalInfo student={student} />
              
              {/* Preferências e Segurança */}
              <View className="rounded-3xl border border-border/40 bg-card p-6 shadow-sm">
                <Text className="mb-5 text-lg font-bold text-foreground">Preferências e Segurança</Text>

                <View className="gap-6">
                  {/* Biometria (se suportado pelo hardware) */}
                  {bioSupported && (
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-start flex-1 mr-4">
                        <View className="mr-3 mt-0.5 h-8 w-8 items-center justify-center rounded-full bg-muted">
                          <Fingerprint size={16} color={colors[scheme].mutedForeground} />
                        </View>
                        <View className="flex-1">
                          <Text className="text-base font-semibold leading-tight text-foreground">Login Biométrico</Text>
                          <Text className="text-xs text-muted-foreground mt-0.5">
                            Acessar o aplicativo usando Face ID ou impressão digital.
                          </Text>
                        </View>
                      </View>
                      <Switch checked={bioActive} onCheckedChange={handleBioToggle} />
                    </View>
                  )}

                  {/* Separador se biometria for suportada */}
                  {bioSupported && <View className="h-px bg-border/40 w-full" />}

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
                        <Text className="text-base font-semibold leading-tight text-foreground">Tema do Aplicativo</Text>
                        <Text className="text-xs text-muted-foreground mt-0.5">
                          Escolha como o aplicativo deve ser exibido.
                        </Text>
                      </View>
                    </View>

                    {/* Segmented Control para seleção do tema */}
                    <View className="flex-row bg-muted/60 p-1 rounded-xl w-full">
                      <Pressable
                        onPress={() => setThemePreference('light')}
                        className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-lg active:opacity-75 ${
                          themePreference === 'light' ? 'bg-card shadow-sm border border-border/10' : ''
                        }`}
                      >
                        <Sun size={14} color={themePreference === 'light' ? colors[scheme].primary : colors[scheme].mutedForeground} />
                        <Text className={`text-xs font-bold ${
                          themePreference === 'light' ? 'text-primary' : 'text-muted-foreground'
                        }`}>
                          Claro
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setThemePreference('dark')}
                        className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-lg active:opacity-75 ${
                          themePreference === 'dark' ? 'bg-card shadow-sm border border-border/10' : ''
                        }`}
                      >
                        <Moon size={14} color={themePreference === 'dark' ? colors[scheme].primary : colors[scheme].mutedForeground} />
                        <Text className={`text-xs font-bold ${
                          themePreference === 'dark' ? 'text-primary' : 'text-muted-foreground'
                        }`}>
                          Escuro
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => setThemePreference('system')}
                        className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-lg active:opacity-75 ${
                          themePreference === 'system' ? 'bg-card shadow-sm border border-border/10' : ''
                        }`}
                      >
                        <Smartphone size={14} color={themePreference === 'system' ? colors[scheme].primary : colors[scheme].mutedForeground} />
                        <Text className={`text-xs font-bold ${
                          themePreference === 'system' ? 'text-primary' : 'text-muted-foreground'
                        }`}>
                          Automático
                        </Text>
                      </Pressable>
                    </View>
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
                  className="mb-8 md:mb-0 flex-row items-center justify-center rounded-2xl bg-destructive/10 p-4 min-h-[44px] w-full"
                >
                  <LogOut size={20} color={colors[scheme].destructive} />
                  <Text className="ml-2 font-bold text-destructive">Sair do Aplicativo</Text>
                </Pressable>
              )}
            </View>

            {/* Coluna Direita - Visão Geral Acadêmica & Progresso */}
            <View className="w-full md:w-[62%] flex-col gap-6">
              <AcademicSummary
                totalSubjects={student.totalSubjects}
                averageGrade={student.averageGrade}
                attendanceRate={student.attendanceRate}
              />
              <CourseProgress progress={student.courseProgress} />
            </View>

          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

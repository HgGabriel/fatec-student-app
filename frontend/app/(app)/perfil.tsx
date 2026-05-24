import {
  View,
  Text,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertCircle, LogOut } from 'lucide-react-native';
import { router } from 'expo-router';
import { useStudent } from '@/hooks/useStudent';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { CourseProgress } from '@/components/profile/CourseProgress';
import { AcademicSummary } from '@/components/profile/AcademicSummary';
import { InstitutionalInfo } from '@/components/profile/InstitutionalInfo';
import { useCallback, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import { getToken, removeToken } from '@/lib/auth';
import { getSavedPushTokenId, deleteTokenFromBackend } from '@/lib/notifications';

export default function PerfilScreen() {
  const { student, loading, error, refetch } = useStudent();
  const [uploading, setUploading] = useState(false);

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
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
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
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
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
        <ActivityIndicator size="large" color="#d71921" />
      </View>
    );
  }

  if (error && !student) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <AlertCircle className="mb-4 text-destructive" size={48} color="#ef4444" />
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
          <ActivityIndicator size="large" color="#d71921" />
          <Text className="mt-4 font-bold text-white">Enviando foto...</Text>
        </View>
      )}

      <ScrollView
        contentContainerClassName="pb-24"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} colors={['#d71921']} />
        }>
        
        <View className="w-full max-w-7xl mx-auto px-6 py-6">
          <ProfileHeader student={student} onEditPhoto={handleEditPhoto} />
          
          <View className="flex-row flex-wrap gap-6 mt-6">
            <View className="w-full md:flex-1 min-w-[300px]">
              <InstitutionalInfo student={student} />
            </View>
            <View className="w-full md:flex-1 min-w-[300px]">
              <AcademicSummary
                totalSubjects={student.totalSubjects}
                averageGrade={student.averageGrade}
                attendanceRate={student.attendanceRate}
              />
            </View>
            <View className="w-full md:flex-1 min-w-[300px]">
              <CourseProgress progress={student.courseProgress} />
            </View>
          </View>

          <Pressable
            onPress={async () => {
              // B11: Delete push token from backend before clearing session
              const pushTokenId = await getSavedPushTokenId();
              if (pushTokenId) {
                await deleteTokenFromBackend(pushTokenId);
              }
              await removeToken();
              router.replace('/');
            }}
            className="mb-8 mt-8 flex-row items-center justify-center rounded-xl bg-destructive/10 p-4 min-h-[44px] w-full md:w-auto md:self-start md:px-8">
            <LogOut size={20} color="#ef4444" />
            <Text className="ml-2 font-bold text-destructive">Sair do Aplicativo</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

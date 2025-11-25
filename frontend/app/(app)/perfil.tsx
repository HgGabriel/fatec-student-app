import { useState } from 'react';
import { ScrollView, View, Text, Image, Pressable, Alert, ActivityIndicator } from 'react-native';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Camera, Hash, Mail, User, AlertCircle } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { Separator } from '@rn-primitives/context-menu';
import { useStudent } from '@/hooks/useStudent';

export default function PerfilScreen() {
  const { student, loading, error, refetch } = useStudent();
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);

  const handlePhotoClick = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permissão necessária',
        'Precisamos de acesso à sua galeria para alterar a foto.'
      );
      return;
    }

    Alert.alert('Foto de Perfil', 'Escolha uma opção', [
      {
        text: 'Escolher da Galeria',
        onPress: async () => {
          let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
          });

          if (!result.canceled) {
            setProfilePhoto(result.assets[0].uri);
            Alert.alert('Sucesso', 'Foto de perfil atualizada!');
          }
        },
      },
      {
        text: 'Tirar Foto',
        onPress: async () => {
          const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
          if (cameraPermission.status !== 'granted') {
            Alert.alert(
              'Permissão necessária',
              'Precisamos de acesso à sua câmera para tirar uma foto.'
            );
            return;
          }

          let result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 1,
          });

          if (!result.canceled) {
            setProfilePhoto(result.assets[0].uri);
            Alert.alert('Sucesso', 'Foto de perfil atualizada!');
          }
        },
      },
      {
        text: 'Cancelar',
        style: 'cancel',
      },
    ]);
  };

  // Loading state
  if (loading) {
    return (
      <View className="flex-1 bg-background justify-center items-center">
        <ActivityIndicator size="large" color="#6366f1" />
        <Text className="text-muted-foreground mt-4">Carregando seu perfil...</Text>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-6">
        <View className="items-center">
          <View className="bg-destructive/10 p-4 rounded-full mb-4">
            <AlertCircle color="#ef4444" size={48} />
          </View>
          <Text className="text-xl font-bold text-foreground mb-2">Ops! Algo deu errado</Text>
          <Text className="text-muted-foreground text-center mb-6">
            {error.message || 'Não foi possível carregar seus dados'}
          </Text>
          <Button onPress={refetch} className="px-8">
            <Text className="text-primary-foreground font-semibold">Tentar Novamente</Text>
          </Button>
        </View>
      </View>
    );
  }

  // No data state
  if (!student) {
    return (
      <View className="flex-1 bg-background justify-center items-center px-6">
        <Text className="text-muted-foreground">Nenhum dado disponível</Text>
      </View>
    );
  }

  // Use profilePhoto from state if set, otherwise use student's profilePhoto
  const displayPhoto = profilePhoto || student.profilePhoto;
  const averageGrade = student.averageGrade.toFixed(1);
  const attendanceRate = student.attendanceRate.toFixed(0);

  return (
    <ScrollView className="flex-1 bg-background">
      <View className="gap-3 space-y-6 p-6">
        <View className="mb-2">
          <Text className="text-3xl font-bold text-foreground">Meu Perfil</Text>
          <Text className="mt-1 text-muted-foreground">
            Visualize e edite suas informações pessoais
          </Text>
        </View>

        <Card>
          <CardHeader>
            <CardTitle>Foto de Perfil</CardTitle>
          </CardHeader>
          <CardContent className="items-center">
            <View className="relative">
              {displayPhoto ? (
                <Image
                  source={{ uri: displayPhoto }}
                  className="h-40 w-40 rounded-full border-4 border-primary object-cover"
                />
              ) : (
                <View className="h-40 w-40 rounded-full border-4 border-primary bg-muted object-cover items-center justify-center">
                  <User className="text-primary" size={60} />
                </View>
              )}
              <Pressable
                onPress={handlePhotoClick}
                className="absolute bottom-1 right-1 h-12 w-12 items-center justify-center rounded-full bg-primary">
                <Camera className="text-primary-foreground" size={24} />
              </Pressable>
            </View>
            <Text className="mt-4 text-center text-sm text-muted-foreground">
              Toque no ícone da câmera para alterar sua foto
            </Text>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informações Pessoais</CardTitle>
            <CardDescription>Seus dados cadastrados no sistema.</CardDescription>
          </CardHeader>
          <CardContent>
            <View className="flex-row items-center p-4">
              <User className="h-6 w-6 text-primary" />
              <View className="ml-4">
                <Text className="text-sm text-muted-foreground">Nome Completo</Text>
                <Text className="text-base font-semibold text-foreground">{student.name}</Text>
              </View>
            </View>

            <Separator />

            <View className="flex-row items-center p-4">
              <Hash className="h-6 w-6 text-primary" />
              <View className="ml-4">
                <Text className="text-sm text-muted-foreground">RA (Registro Acadêmico)</Text>
                <Text className="text-base font-semibold text-foreground">{student.ra}</Text>
              </View>
            </View>

            <Separator />

            <View className="flex-row items-center p-4">
              <Mail className="h-6 w-6 text-primary" />
              <View className="ml-4">
                <Text className="text-sm text-muted-foreground">Email Institucional</Text>
                <Text className="text-base font-semibold text-foreground">{student.email}</Text>
              </View>
            </View>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Progresso do Curso</CardTitle>
          </CardHeader>
          <CardContent>
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-sm font-medium text-foreground">Conclusão do Curso</Text>
              <Text className="text-2xl font-bold text-primary">{student.courseProgress}%</Text>
            </View>
            <Progress value={student.courseProgress} className="h-4" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumo Acadêmico</CardTitle>
          </CardHeader>
          <CardContent className="gap-3 space-y-4">
            <View className="rounded-lg bg-muted p-4">
              <Text className="mb-1 text-sm text-muted-foreground">Disciplinas Cursando</Text>
              <Text className="text-3xl font-bold text-foreground">
                {student.totalSubjects}
              </Text>
            </View>
            <View className="rounded-lg bg-muted p-4">
              <Text className="mb-1 text-sm text-muted-foreground">Média Geral</Text>
              <Text className="text-3xl font-bold text-foreground">{averageGrade}</Text>
            </View>
            <View className="rounded-lg bg-muted p-4">
              <Text className="mb-1 text-sm text-muted-foreground">Taxa de Presença</Text>
              <Text className="text-3xl font-bold text-foreground">{attendanceRate}%</Text>
            </View>
          </CardContent>
        </Card>
      </View>
    </ScrollView>
  );
}

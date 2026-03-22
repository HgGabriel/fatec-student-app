import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Camera } from 'lucide-react-native';
import { Student } from '@/types/student';

interface ProfileHeaderProps {
  student: Student;
  onEditPhoto: () => void;
}

export function ProfileHeader({ student, onEditPhoto }: ProfileHeaderProps) {
  return (
    <View className="mb-6 items-center">
      {/* Avatar Container with Glow/Border */}
      <View className="relative mb-4">
        <View className="h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gray-100 shadow-sm">
          {/* Placeholder or Actual Image */}
          {student.profilePhoto ? (
            <Image
              source={{ uri: student.profilePhoto }}
              className="h-full w-full"
              contentFit="cover"
            />
          ) : (
            <View className="h-full w-full items-center justify-center bg-gray-200">
              <Text className="text-4xl font-bold text-gray-400">{student.name.charAt(0)}</Text>
            </View>
          )}
        </View>

        {/* Edit Badge */}
        <Pressable
          onPress={onEditPhoto}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          className="absolute bottom-0 right-0 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-4 border-white bg-[#d71921] p-2 shadow-sm">
          <Camera size={20} color="white" />
        </Pressable>
      </View>

      {/* Name & Role */}
      <Text className="mb-1 text-center text-2xl font-bold text-foreground">{student.name}</Text>
      <Text className="text-center font-medium text-muted-foreground">Estudante FATEC</Text>
    </View>
  );
}

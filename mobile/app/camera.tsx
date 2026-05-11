import { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import * as api from "../src/api/client";
import { palette, spacing, typography } from "../src/theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface CapturedImage {
  uri: string;
  name: string;
  type: string;
}

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [captured, setCaptured] = useState<CapturedImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const cameraRef = useRef<any>(null);
  const insets = useSafeAreaInsets();

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Ionicons name="camera-outline" size={48} color={palette.muted} />
        <Text style={styles.permissionText}>
          Fiş fotoğrafı çekmek için kamera izni gereklidir.
        </Text>
        <TouchableOpacity style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>İzin Ver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync();
      setCaptured((prev) => [
        ...prev,
        {
          uri: photo.uri,
          name: `fis_${Date.now()}.jpg`,
          type: "image/jpeg",
        },
      ]);
    } catch {
      Alert.alert("Hata", "Fotoğraf çekilemedi.");
    }
  };

  const pickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsMultipleSelection: true,
      selectionLimit: 20 - captured.length,
    });

    if (!result.canceled) {
      const newImages = result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.fileName || `gallery_${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      }));
      setCaptured((prev) => [...prev, ...newImages].slice(0, 20));
    }
  };

  const removeImage = (uri: string) => {
    setCaptured((prev) => prev.filter((img) => img.uri !== uri));
  };

  const handleUpload = async () => {
    if (captured.length === 0) {
      Alert.alert("Uyarı", "Önce bir fotoğraf çekin veya galeriden seçin.");
      return;
    }

    setUploading(true);
    try {
      await api.uploadReceipts(captured);
      Alert.alert(
        "Başarılı",
        "Fişiniz başarıyla muhasebeye iletildi!",
        [
          {
            text: "Tamam",
            onPress: () => {
              setCaptured([]);
              router.back();
            },
          },
        ]
      );
    } catch (e: any) {
      Alert.alert("Hata", e.message || "Yükleme sırasında bir hata oluştu.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView ref={cameraRef} style={styles.camera} facing="back">
          {/* Top Bar */}
          <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => router.back()}
            >
              <Ionicons name="close" size={24} color={palette.onSurface} />
            </TouchableOpacity>

            {captured.length > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{captured.length}/20</Text>
              </View>
            )}
          </View>

          {/* Bottom Controls */}
          <View style={styles.bottomBar}>
            {/* Gallery */}
            <TouchableOpacity style={styles.galleryBtn} onPress={pickFromGallery}>
              <Ionicons name="images-outline" size={24} color={palette.onSurface} />
            </TouchableOpacity>

            {/* Capture */}
            <TouchableOpacity
              style={styles.captureOuter}
              onPress={takePhoto}
              disabled={captured.length >= 20}
            >
              <View style={styles.captureInner} />
            </TouchableOpacity>

            {/* Upload */}
            <TouchableOpacity
              style={[
                styles.uploadBtn,
                captured.length === 0 && styles.uploadBtnDisabled,
              ]}
              onPress={handleUpload}
              disabled={uploading || captured.length === 0}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={palette.bg} />
              ) : (
                <Ionicons
                  name="cloud-upload-outline"
                  size={24}
                  color={captured.length > 0 ? palette.bg : palette.muted}
                />
              )}
            </TouchableOpacity>
          </View>
        </CameraView>
      </View>

      {/* Thumbnails */}
      {captured.length > 0 && (
        <View style={styles.thumbnailsOuter}>
          <View style={styles.thumbnails}>
            {captured.map((img, i) => (
              <View key={img.uri} style={styles.thumbWrapper}>
                <View style={styles.thumb}>
                  <Ionicons name="image" size={20} color={palette.onSurfaceVariant} />
                </View>
                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => removeImage(img.uri)}
                >
                  <Ionicons name="close-circle" size={18} color={palette.error} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.bg,
  },
  center: {
    flex: 1,
    backgroundColor: palette.bg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing["2xl"],
    gap: spacing.md,
  },
  permissionText: {
    ...typography.bodyMd,
    color: palette.onSurfaceVariant,
    textAlign: "center",
    flexShrink: 1,
  },
  btn: {
    backgroundColor: palette.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: spacing["2xl"],
  },
  btnText: {
    ...typography.headlineSm,
    color: palette.bg,
    fontWeight: "600",
  },
  cameraContainer: {
    flex: 1,
    overflow: "hidden",
  },
  camera: {
    flex: 1,
    justifyContent: "space-between",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingTop: 48,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  countBadge: {
    backgroundColor: "rgba(192,193,255,0.3)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  countText: {
    ...typography.labelCaps,
    color: palette.onSurface,
    flexShrink: 1,
  },
  textNowrap: { flexShrink: 1 },
  textWrap: { flexShrink: 1, flexWrap: "wrap" },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingBottom: 48,
    paddingHorizontal: spacing.xl,
  },
  galleryBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  captureOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: palette.onSurface,
    alignItems: "center",
    justifyContent: "center",
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: palette.onSurface,
  },
  uploadBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: palette.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadBtnDisabled: {
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  thumbnailsOuter: {
    backgroundColor: "#1F1F27",
    borderTopWidth: 1,
    borderTopColor: palette.border,
    paddingVertical: spacing.md,
  },
  thumbnails: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  thumbWrapper: {
    position: "relative",
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: "center",
    justifyContent: "center",
  },
  removeBtn: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: palette.bg,
    borderRadius: 10,
  },
});

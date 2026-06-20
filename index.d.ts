declare module "react-native-signature-canvas" {
  import React from "react";
  import { StyleProp, ViewStyle } from "react-native";
  import { WebViewProps } from "react-native-webview";

  // Enhanced type definitions with better error handling

  type ImageType = "image/png" | "image/jpeg" | "image/svg+xml" | "application/pdf" | "application";

  type DataURL = string; // Simplified - should be base64 data URL

  type ForwardRef<T, P> = React.ForwardRefExoticComponent<
    React.PropsWithoutRef<P> & React.RefAttributes<T>
  >;

  // Enhanced callback types
  type SignatureCallback = (signature: string) => void;
  type EmptyCallback = () => void;
  type ErrorCallback = (error: Error) => void;

  // Rotation angle type - only 0, 90, 180, 270 are supported
  type RotationAngle = 0 | 90 | 180 | 270;

  export type SignatureViewProps = {
    androidHardwareAccelerationDisabled?: boolean;
    autoClear?: boolean;
    backgroundColor?: string;
    bgHeight?: number;
    bgWidth?: number;
    bgSrc?: string;
    clearText?: string;
    confirmText?: string;
    customHtml?: (injectedJavaScript: string) => string;
    dataURL?: DataURL;
    descriptionText?: string;
    dotSize?: number;
    imageType?: ImageType;
    minWidth?: number;
    maxWidth?: number;
    minDistance?: number;
    onError?: ErrorCallback;
    nestedScrollEnabled?: boolean;
    showsVerticalScrollIndicator?: boolean;
    onOK?: SignatureCallback;
    onEmpty?: EmptyCallback;
    onClear?: EmptyCallback;
    onUndo?: EmptyCallback;
    onRedo?: EmptyCallback;
    onDraw?: EmptyCallback;
    onErase?: EmptyCallback;
    onGetData?: (data: string) => void; // Should be JSON string
    onChangePenColor?: EmptyCallback;
    onChangePenSize?: EmptyCallback;
    onBegin?: EmptyCallback;
    onEnd?: EmptyCallback;
    onLoadEnd?: EmptyCallback;
    overlayHeight?: number;
    overlayWidth?: number;
    overlaySrc?: string;
    penColor?: string;
    rotated?: boolean;
    style?: StyleProp<ViewStyle>;
    scrollable?: boolean;
    trimWhitespace?: boolean;
    webStyle?: string;
    webviewContainerStyle?: StyleProp<ViewStyle>;
    androidLayerType?: "none" | "software" | "hardware";
    webviewProps?: Partial<WebViewProps>;
  };

  export type SignatureViewRef = {
    changePenColor: (color: string) => void;
    changePenSize: (minW: number, maxW: number) => void;
    clearSignature: () => void;
    draw: () => void;
    erase: () => void;
    getData: () => void;
    readSignature: () => void;
    undo: () => void;
    redo: () => void;
    fromData: (pointGroups: any[], suppressClear?: boolean) => void;
    /** Set dataURL without causing WebView reload - useful for restoring signatures */
    setDataURL: (url: string) => void;
    /** Force reinitialize WebView - useful for bottom sheets/modals where WebView state is lost */
    reinitialize: () => void;
    /**
     * Rotate the current canvas content to the specified angle.
     * Only supports 0, 90, 180, 270 degrees.
     * - Does not affect undo/redo history stack
     * - Previously drawn strokes are preserved
     * - Post-rotation exports reflect the rotated version
     * - trimWhitespace recalculates boundaries after rotation
     */
    rotateSignature: (angle: RotationAngle) => void;
  };

  // Enhanced component interface with better type safety
  interface SignatureCanvasComponent
    extends ForwardRef<SignatureViewRef, SignatureViewProps> {
    displayName?: string;
  }

  const SignatureView: SignatureCanvasComponent;
  export default SignatureView;

  // Export additional types for external use
  export { SignatureViewProps, SignatureViewRef, ImageType, DataURL, RotationAngle };
}

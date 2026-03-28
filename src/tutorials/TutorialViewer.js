import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function TutorialViewer({ tutorial, onClose }) {
  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = tutorial.steps.length;

  const htmlContent = generateHTML(tutorial, currentStep);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{tutorial.title}</Text>
        <Text style={styles.stepCounter}>
          {currentStep + 1} / {totalSteps}
        </Text>
      </View>

      {/* Animation area */}
      <View style={styles.animationContainer}>
        <WebView
          key={currentStep}
          source={{ html: htmlContent }}
          style={styles.webview}
          scrollEnabled={false}
          javaScriptEnabled={true}
        />
      </View>

      {/* Step description */}
      <View style={styles.descriptionBox}>
        <Text style={styles.stepTitle}>{tutorial.steps[currentStep].title}</Text>
        <Text style={styles.stepDesc}>{tutorial.steps[currentStep].description}</Text>
      </View>

      {/* Progress dots */}
      <View style={styles.dotsRow}>
        {tutorial.steps.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, i === currentStep && styles.dotActive]}
          />
        ))}
      </View>

      {/* Navigation */}
      <View style={styles.navRow}>
        <TouchableOpacity
          style={[styles.navBtn, currentStep === 0 && styles.navBtnDisabled]}
          onPress={() => setCurrentStep(Math.max(0, currentStep - 1))}
          disabled={currentStep === 0}
        >
          <Ionicons name="arrow-back" size={20} color={currentStep === 0 ? COLORS.textMuted : COLORS.text} />
          <Text style={[styles.navText, currentStep === 0 && styles.navTextDisabled]}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navBtn, styles.navBtnPrimary]}
          onPress={() => {
            if (currentStep < totalSteps - 1) {
              setCurrentStep(currentStep + 1);
            } else {
              onClose();
            }
          }}
        >
          <Text style={styles.navTextPrimary}>
            {currentStep === totalSteps - 1 ? 'Done' : 'Next'}
          </Text>
          <Ionicons
            name={currentStep === totalSteps - 1 ? 'checkmark' : 'arrow-forward'}
            size={20}
            color="#fff"
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function generateHTML(tutorial, stepIndex) {
  const step = tutorial.steps[stepIndex];
  return `
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #0F172A;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100vh;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
  }
  .scene {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  svg {
    max-width: 90%;
    max-height: 90%;
  }
  ${step.css || ''}
</style>
</head>
<body>
<div class="scene">
  ${step.svg}
</div>
</body>
</html>`;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  closeBtn: {
    padding: SPACING.xs,
  },
  title: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text,
    marginLeft: SPACING.sm,
  },
  stepCounter: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textMuted,
  },
  animationContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  webview: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  descriptionBox: {
    padding: SPACING.lg,
    backgroundColor: COLORS.bgCard,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  stepTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  stepDesc: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.bgCard,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.bgElevated,
  },
  dotActive: {
    backgroundColor: COLORS.primary,
    width: 24,
  },
  navRow: {
    flexDirection: 'row',
    padding: SPACING.md,
    gap: SPACING.sm,
    backgroundColor: COLORS.bgCard,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  navBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.bgElevated,
    gap: SPACING.sm,
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnPrimary: {
    backgroundColor: COLORS.primary,
  },
  navText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text,
    fontWeight: FONTS.weights.medium,
  },
  navTextDisabled: {
    color: COLORS.textMuted,
  },
  navTextPrimary: {
    fontSize: FONTS.sizes.md,
    color: '#fff',
    fontWeight: FONTS.weights.semibold,
  },
});

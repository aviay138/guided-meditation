#!/usr/bin/env bash
# מריצים פעם אחת אחרי `npx cap add ios`: מוסיף ל-Info.plist הרשאת מיקרופון והשמעה כשהמסך נעול
set -e
cd "$(dirname "$0")/../ios/App/App"
P=Info.plist
B=/usr/libexec/PlistBuddy
$B -c "Add :NSMicrophoneUsageDescription string 'המיקרופון משמש להקלטת המדיטציות בקולך. ההקלטות נשמרות רק במכשיר שלך.'" $P 2>/dev/null || $B -c "Set :NSMicrophoneUsageDescription 'המיקרופון משמש להקלטת המדיטציות בקולך. ההקלטות נשמרות רק במכשיר שלך.'" $P
$B -c "Add :UIBackgroundModes array" $P 2>/dev/null || true
$B -c "Add :UIBackgroundModes:0 string audio" $P 2>/dev/null || true
$B -c "Add :ITSAppUsesNonExemptEncryption bool false" $P 2>/dev/null || true
echo "Info.plist עודכן"

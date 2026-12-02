# महाबोली — Android App

महाराष्ट्रातील बोलींचे जतन, संकलन व भाषांतर. Expo (React Native, SDK 58) मध्ये बनवलेले app.

## Screens
- **मुख्यपृष्ठ**: ओळख, आकडेवारी (नोंदी / बोली / ध्वनिमुद्रणे), अलीकडील नोंदी
- **योगदान**: बोली, प्रदेश, गाव, प्रकार (शब्द/म्हण/वाक्य/ओवी/कथा), बोलीतील मजकूर, प्रमाण मराठी अर्थ, इंग्रजी अर्थ, उदाहरण, 🎙 आवाज रेकॉर्डिंग, नाव, वय, संमती
- **शब्दकोश**: शोध (बोली ⇄ प्रमाण मराठी ⇄ इंग्रजी) + बोलीनुसार फिल्टर
- **नोंद तपशील**: पूर्ण माहिती + रेकॉर्डिंग ऐका + हटवा
- **माहिती**: उपक्रमाची माहिती + नोंदी JSON मध्ये निर्यात (share)

सध्या सर्व नोंदी फोनमध्येच (offline) जतन होतात.

## फोनवर लगेच चालवून पाहा (Expo Go)
```
npm install
npx expo start
```
फोनवर **Expo Go** app (Play Store) install करा आणि terminal मधील QR code scan करा.

## APK बनवा
```
npm install -g eas-cli
eas login              # expo.dev वर free account
eas build -p android --profile preview
```
Build झाल्यावर APK ची download link मिळेल — ती फोनवर install करा.
Play Store साठी: `eas build -p android --profile production` (.aab फाईल).

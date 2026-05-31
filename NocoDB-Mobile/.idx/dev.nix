# Firebase Studio — NocoDB Mobile (Expo SDK 56)
# https://firebase.google.com/docs/studio/customize-workspace

{ pkgs, ... }: {

  channel = "stable-24.11";

  packages = [
    pkgs.nodejs_20
    pkgs.nodePackages.npm
  ];

  env = {
    EXPO_NO_TELEMETRY = "1";
  };

  idx = {
    extensions = [
      # TypeScript & React Native
      "dbaeumer.vscode-eslint"
      "esbenp.prettier-vscode"
      "msjsdiag.vscode-react-native"
      "dsznajder.es7-react-js-snippets"

      # Expo
      "expo.vscode-expo-tools"

      # Git
      "eamodio.gitlens"

      # Tailwind (선택)
      "bradlc.vscode-tailwindcss"
    ];

    workspace = {
      onCreate = {
        # 의존성 설치
        install-deps = "cd NocoDB-Mobile && npm install --legacy-peer-deps";
      };

      onStart = {
        # Expo 웹 서버 시작
        expo-web = "cd NocoDB-Mobile && npx expo start --web --port 8083";
      };
    };

    previews = {
      enable = true;
      previews = {
        web = {
          command = [
            "npx"
            "expo"
            "start"
            "--web"
            "--port"
            "$PORT"
            "--non-interactive"
          ];
          manager = "web";
          cwd = "NocoDB-Mobile";
        };
      };
    };
  };
}

# Firebase Studio — NocoDB Mobile (Expo SDK 56)
# 루트 레포용 dev.nix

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
      "dbaeumer.vscode-eslint"
      "esbenp.prettier-vscode"
      "msjsdiag.vscode-react-native"
      "dsznajder.es7-react-js-snippets"
      "expo.vscode-expo-tools"
      "eamodio.gitlens"
    ];

    workspace = {
      onCreate = {
        install-deps = "cd NocoDB-Mobile && npm install --legacy-peer-deps";
      };
      onStart = {
        expo-web = "cd NocoDB-Mobile && npx expo start --web --port $PORT --non-interactive";
      };
    };

    previews = {
      enable = true;
      previews = {
        web = {
          command = [
            "bash" "-c"
            "cd NocoDB-Mobile && npx expo start --web --port $PORT --non-interactive"
          ];
          manager = "web";
        };
      };
    };
  };
}

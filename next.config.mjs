/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // MVP 는 ESLint 설정 없이 배포 가능하도록 빌드 중 lint 를 건너뜁니다. (타입 검사는 그대로 수행)
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;

# Bean Engine 前后端协同开发规则

## 项目结构

- 前端（当前项目）：`D:\www\bean-engine-fe`（Angular）
- 后端：`D:\www\bean-engine-be`（NestJS，监听 3000 端口）

## 前后端联调约定

- 前端本地环境 API 指向 `http://localhost:3000`（见 `src/environments/environment.ts`）
- 线上 API 指向 `http://searchgank.com:3000`

## 代码生成要求

涉及接口的改动时，同时生成前后端代码：

- 新增/修改 API 时，先在后端 `D:\www\bean-engine-be` 中实现或调整对应 Controller/Service，再在前端调用
- 后端接口路径、请求参数、响应结构变更时，同步更新前端的请求代码和类型定义
- 涉及跨项目的修改时，明确指出每个文件所属的项目（fe/be），避免改错位置

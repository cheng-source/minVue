// 这个文件会帮我们打包packages下的模块，最终打包出js文件

import minimist from "minimist";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import esbuild from "esbuild";
// node中的命令参数通过process.argv来获取
const args = minimist(process.argv.slice(2));
const __filename = fileURLToPath(import.meta.url);
console.log("🚀 ~ import.meta.url:", import.meta.url);
const require = createRequire(import.meta.url);
const __dirname = dirname(__filename);
const target = args._[0] || "reactivity"; // 打包哪个项目
const format = args.f || "iife"; // 打包后的模块化规范

// 入口文件
const entry = resolve(__dirname, `../packages/${target}/src/index.ts`);
const pkg = require(`../packages/${target}/package.json`);
console.log(resolve(__dirname, `../packages/${target}/src/index.ts`));

esbuild
  .context({
    entryPoints: [entry],
    outfile: resolve(__dirname, `../packages/${target}/dist/${target}.js`),
    bundle: true,
    platform: "browser",
    sourcemap: true,
    format,
    globalName: pkg.buildOptions?.name,
  })
  .then((ctx) => {
    console.log("start dev");
    return ctx.watch();
  });

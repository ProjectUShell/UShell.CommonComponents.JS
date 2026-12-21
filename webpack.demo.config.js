const fs = require('fs')
const path = require('path')
const HtmlWebpackPlugin = require('html-webpack-plugin')
const MinimizerPlugin = require('minimizer-webpack-plugin')

/*
 * Component playground of ushell-common-components (src/demo): every component with documented
 * examples and their source code. Not part of the library build (tsconfig excludes src/demo).
 *
 *   npm run demo         dev server on http://localhost:3010 (hot reload of library and examples)
 *   npm run demo:build   static build in dist-demo/
 */
module.exports = (env = {}, argv = {}) => ({
  entry: './src/demo/main.tsx',
  output: { path: path.resolve(__dirname, 'dist-demo'), publicPath: '/', clean: true },
  devtool: argv.mode === 'production' ? false : 'eval-cheap-module-source-map',
  devServer: {
    port: 3010,
    historyApiFallback: true,
    static: path.resolve(__dirname, 'src/demo/public'),
    client: { overlay: { errors: true, warnings: false } },
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        exclude: /node_modules/,
        loader: 'ts-loader',
        // type checking: npm run typecheck (library) - the playground is transpiled only
        options: { transpileOnly: true, compilerOptions: { noEmit: false, declaration: false } },
      },
      { test: /\.css$/i, use: ['style-loader', 'css-loader', 'postcss-loader'] },
    ],
  },
  resolve: { extensions: ['.tsx', '.ts', '.js'] },
  plugins: [
    new HtmlWebpackPlugin({ template: './src/demo/index.html' }),
    // the files the dev server takes from src/demo/public
    {
      apply: (compiler) =>
        compiler.hooks.afterEmit.tap('PublicFiles', () => {
          if (argv.mode === 'production')
            fs.cpSync(path.resolve(__dirname, 'src/demo/public'), compiler.outputPath, {
              recursive: true,
            })
        }),
    },
  ],
  // terser instead of the minifier of webpack 5.114: with that one the page stays empty
  optimization: { minimizer: [new MinimizerPlugin({ minify: MinimizerPlugin.terserMinify })] },
  performance: { hints: false },
})

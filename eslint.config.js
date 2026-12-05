import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import globals from 'globals'
export default [
 {ignores:['.tools/**','node_modules/**','dist/**','data/**','artifacts/**']},
 js.configs.recommended,
 ...tseslint.configs.recommended,
 {languageOptions:{globals:{...globals.browser,...globals.node,...globals.serviceworker}}},
 {rules:{'no-irregular-whitespace':['error',{skipStrings:true,skipTemplates:true,skipJSXText:true}],'@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_',caughtErrorsIgnorePattern:'^_'}]}}
]

(async()=>{
const {default:path}=await import('node:path');
const {default:{bundle}}=await import('./bundle.cjs');
const src=process.env.GRADE_SOURCE;
const {markdownToAST,extractASTNodes,makeIndexer}=await bundle(
  "export {markdownToAST,extractASTNodes} from './source/common/modules/markdown-utils/index.ts'; export {default as makeIndexer} from './source/app/service-providers/fsal/util/file-parser.ts';",
  {aliases:{'@common':path.join(src,'source/common'),'source':path.join(src,'source')},plugins:[{
    name:'headless-app-locale',setup(build){
      build.onResolve({filter:/app-service-container$/},()=>({path:'locale',namespace:'app-fixture'}));
      build.onLoad({filter:/.*/,namespace:'app-fixture'},()=>({contents:"export const isAppServiceContainerReady=()=>false;export const getAppServiceContainer=()=>{throw Error('service unavailable')};"}));
    }
  }]}
);
const index=makeIndexer('[0-9]{14}');
const cases=[
 ['middle of bold','**some #tag here**','#tag','StrongEmphasis'],
 ['ordinary underscore tag','#tag_with_underscore','#tag_with_underscore',null],
 ['opening bold','**#tag here**','#tag','StrongEmphasis'],
 ['closing bold','**some #tag**','#tag','StrongEmphasis'],
 ['opening italic','*#tag here*','#tag','Emphasis'],
 ['closing italic','*some #tag*','#tag','Emphasis'],
 ['opening underscore bold','__#tag here__','#tag','StrongEmphasis'],
 ['closing underscore bold','__some #tag__','#tag','StrongEmphasis'],
 ['opening underscore italic','_#tag here_','#tag','Emphasis'],
 ['closing underscore italic','_some #tag_','#tag','Emphasis']
];
const results=cases.map(([test,input,tag,mark])=>{
 const file={name:'sample.md'};index(file,input);
 const tags=file.tags.map(x=>'#'+x);
 const formats=extractASTNodes(markdownToAST(input),'Emphasis').map(x=>x.which==='bold'?'StrongEmphasis':'Emphasis');
 return {test,input,expected:{tags:[tag],formats:mark?[mark]:[]},actual:{tags,formats},pass:tags.length===1&&tags[0]===tag&&(mark?formats.includes(mark):formats.length===0)};
});
console.log(JSON.stringify({results},null,2));
process.exitCode=Number(results.some(x=>!x.pass));
})().catch(e=>{console.error(e);process.exitCode=2;});

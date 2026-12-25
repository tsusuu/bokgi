const{build}=require("./package.json");module.exports={...build,directories:{output:"dist/smoke"},files:[...build.files.filter(f=>f!=="lock.cjs"),{from:"smoke",filter:["lock.cjs"]}]};

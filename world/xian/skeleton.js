import {Matrix4} from '../../vendor/three.module.min.js';

// Blender's edit bones have meaningful local axes. Capture the rigid offset
// from each IK driver to the corresponding edit bone once, in the bind pose.
// The controls can then be solved in shared anatomical frames without making
// skinning depend on the axes chosen by the glTF exporter.
export function bindPose(root,get){
  const joints=[];
  get('Sway').quaternion.identity();
  root.updateWorldMatrix(true,true);
  root.traverse(bone=>{
    if(!bone.isBone)return;
    const driver=get(bone.name.slice(2));
    const bind=new Matrix4().copy(driver.matrixWorld).invert().multiply(bone.matrixWorld);
    bone.matrixAutoUpdate=false;
    joints.push({driver,bone,bind});
  });
  // traverse visits parents first. Preserve this order for the world→local
  // conversion so each hand follows its arm with no one-frame delay.
  return ()=>{
    for(const {driver,bone,bind} of joints){
      bone.matrixWorld.multiplyMatrices(driver.matrixWorld,bind);
      bone.matrix.copy(bone.parent.matrixWorld).invert().multiply(bone.matrixWorld);
    }
  };
}


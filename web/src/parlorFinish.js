import * as T from 'three';

// Draw the fine sepia contours from changes in camera-space depth. Opposite
// samples cancel the slope of flat surfaces, so the floor stays clean.
export function parlorFinish(renderer){
  const size=new T.Vector2();
  const target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1),
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
    samples:2,
  });
  const screen=new T.Scene(), orthographic=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const shader=new T.ShaderMaterial({
    uniforms:{image:{value:target.texture},depth:{value:target.depthTexture},
      pixel:{value:new T.Vector2()},worldFromClip:{value:new T.Matrix4()},opening:{value:0},afternoon:{value:0},unit:{value:1},clip:{value:new T.Vector2()}},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec4 projected;
      void main(){
        #ifdef ENTRY
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        #else
          gl_Position=vec4(position.xy,0.,1.);
        #endif
        projected=gl_Position;
      }`,
    fragmentShader:`
      uniform sampler2D image,depth;
      uniform vec2 pixel,clip;
      uniform float unit,opening,afternoon;
      uniform mat4 worldFromClip;
      varying vec4 projected;
      float distanceAt(vec2 at){
        return clip.x*clip.y/(clip.y-texture2D(depth,at).r*(clip.y-clip.x));
      }
      void main(){
        vec2 st=projected.xy/projected.w*.5+.5;
        vec4 paper=texture2D(image,st);
        if(paper.a<.001)discard;
        float z=distanceAt(st),line=0.,shade=0.;
        for(int i=0;i<4;i++){
          float a=float(i)*.785398;
          vec2 d=vec2(cos(a),sin(a))*pixel;
          float x=distanceAt(st+d)-z, y=distanceAt(st-d)-z;
          line=max(line,smoothstep(.022,.16,max(x,y)+min(0.,min(x,y))));
        }
        for(int i=0;i<12;i++){
          float a=float(i)*2.39996;
          float radius=(.025+.24*pow((float(i)+.5)/12.,2.));
          vec2 d=vec2(cos(a),sin(a))*pixel*radius/unit;
          float l=z-distanceAt(st+d),r=z-distanceAt(st-d);
          float closeness=(clamp(l/radius,-1.,1.)+clamp(r/radius,-1.,1.))*.5;
          shade+=max(0.,closeness-.035)*(1.-smoothstep(.22,.69,max(l,r)));
        }
        vec3 color=paper.rgb/max(.01,paper.a);
        vec4 world=worldFromClip*vec4(st*2.-1.,texture2D(depth,st).r*2.-1.,1.);
        vec3 p=world.xyz/world.w;
        // Project the fanlight and mullions along a shaft of sunlight.
        float depth=dot(p.xz,vec2(.809,.588))+4.37;
        vec2 q=vec2(dot(p.xz,vec2(.588,-.809))+mix(.18,-.12,afternoon)*depth,p.y+mix(.66,.43,afternoon)*depth);
        float glass=(1.-smoothstep(.94,1.13,length(vec2(q.x,max(0.,q.y-2.55)))))
                 *smoothstep(.87,1.06,q.y)*smoothstep(.12,.54,depth);
        float bars=min(abs(mod(q.x+.255,.51)-.255),abs(mod(q.y-.94+.268,.536)-.268));
        float beam=opening<0. ? 0. : glass*mix(.25+.75*smoothstep(.01,.09,bars),1.,opening);
        float shadeAtBack=smoothstep(1.,4.5,-p.z);
        color*=mix(vec3(.93,.91,.92),vec3(.62,.59,.61),shadeAtBack);
        color+=beam*(color+.065)*mix(vec3(1.09,.76,.43),vec3(1.02,.65,.32),afternoon);
        color*=exp(-shade*vec3(.17,.201,.22));
        color=mix(color,color*vec3(.29,.21,.17),line*.5);
        gl_FragColor=vec4(color,paper.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb*=paper.a;
      }`
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  // The doorway and full-screen finish sample the same rays and depth buffer.
  const entry=new T.ShaderMaterial({
    vertexShader:shader.vertexShader,fragmentShader:shader.fragmentShader,
    uniforms:shader.uniforms,defines:{ENTRY:1},side:T.FrontSide
  });
  return (scene,camera,open,study,doorway=null)=>{
    renderer.getDrawingBufferSize(size);
    const scale=Math.min(1,2080/Math.max(size.x,size.y));
    size.multiplyScalar(scale).floor();
    target.setSize(size.x,size.y);
    shader.uniforms.worldFromClip.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    shader.uniforms.opening.value=open;
    shader.uniforms.afternoon.value=study?1:0;
    shader.uniforms.pixel.value.set(1/size.x,1/size.y);
    shader.uniforms.clip.value.set(camera.near,camera.far);
    shader.uniforms.unit.value=32*Math.tan(T.MathUtils.degToRad(camera.fov/2))/(size.y*camera.zoom);
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    if(doorway)doorway.material=entry;
    else renderer.render(screen,orthographic);
  };
}

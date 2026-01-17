const express = require("express");
const fs = require('fs');
var ejs=require('ejs');
const path = require('path');
const app = express();
const multer  = require('multer');
const axios = require('axios')


app.listen(28104, () => {
  console.log("Application started and Listening on port 28104");
  console.log("请打开浏览器，访问 http://localhost:28104");
});


// 设置存储引擎和文件上传路径
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, './uploads/') // 将上传的文件存储在 uploads 文件夹中
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname); // 获取文件原始扩展名
    cb(null, file.fieldname + ext) // 使用原始扩展名生成文件名
  }
});


// serve your css as static
app.use(express.static(__dirname));

// Parse JSON bodies (as sent by API clients)
app.use(express.json());

//设置html模板渲染引擎
app.engine('html',ejs.__express);
//设置渲染引擎为html
app.set('view engine','html');


// 创建 multer 实例
const upload = multer({ storage: storage });


// 上传文件

app.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '未上传文件' });
  }
  res.json({ message: '文件上传成功', filename: req.file.filename });
});



// edge_tts接口

app.get("/edge_tts", async (req, res) => {

  var speaker = req.query.speaker || 'zh-CN-XiaoxiaoNeural'; 
  var text = req.query.text || '你好哟,这里是测试';
  var pitch = req.query.pitch || '+0Hz';
  var rate = req.query.rate || '+0%';

  try {
    // Proxy streaming audio from Python edge-tts service
    const pythonUrl = 'http://127.0.0.1:5002/tts'

    const response = await axios({
      method: 'get',
      url: pythonUrl,
      params: { text, voice: speaker, pitch, rate, format: 'wav' },
      responseType: 'stream'
    })


    // Stream audio back to caller without buffering whole file
    res.setHeader('Content-Type', 'audio/wav')
    response.data.pipe(res)
  } catch (error) {
    console.error('edge_tts proxy error:', error.message)
    res.status(500).send('edge_tts service unavailable')
  }



});


// Proxy for LLM API to avoid CORS
app.post("/llm_proxy", async (req, res) => {
  const targetUrl = req.query.url;
  if (!targetUrl) return res.status(400).send("Missing url parameter");

  try {
    const response = await axios({
      method: 'post',
      url: targetUrl,
      data: req.body,
      responseType: 'stream',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream'
      }
    });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    response.data.pipe(res);

  } catch (error) {
    console.error("Proxy Error:", error.message);
    if (error.response) {
       res.status(error.response.status).send(error.message);
    } else {
       res.status(500).send(error.message);
    }
  }
});


// 修改json接口

app.get("/edit_config", (req, res) => {
    

    var model_path = req.query.model_path;

    var filePath = "./config.json"

    // 读取文件内容
    fs.readFile(filePath, 'utf8', (err, data) => {
        if (err) {
            res.status(500).send('Error reading file');
        } else {
            
            var data = '{"model_path":"' + model_path + '"}';

            console.log(data);

            // 写入修改后的内容到文件
            fs.writeFile(filePath, data, 'utf8', (err) => {
                if (err) {
                    res.status(500).send('Error writing file');
                } else {
                    
                    res.status(200).send('File updated successfully');
                }
            });
        }
    });
  



});


// 文字转语音 页面操作
app.get("/tts", (req, res) => {

    var filePath = "./config.json"


    // 同步地遍历目录并返回目录名
    function getSubdirectories(dirPath) {
        return new Promise((resolve, reject) => {
          fs.readdir(dirPath, { withFileTypes: true }, (err, files) => {
            if (err) {
              return reject(err);
            }
      
            // 过滤出目录项
            const directories = files
              .filter(file => file.isDirectory())
              .map(file => file.name);
      
            resolve(directories);
          });
        });
      }

        // 指定目标目录路径
        const targetDir = './models/';

        var dis;

        // 获取目标目录下的所有目录名
        getSubdirectories(targetDir).then((directories) => {
            
            dis = directories;
          })
          .catch((err) => {
            console.error(err);
          });

    // 读取文件内容
    fs.readFile(filePath, 'utf8', (err, data) => {
        if (err) {
            res.status(500).send('Error reading file,配置文件不存在');
        } else {

            console.log(data);

            const jsonData = JSON.parse(data);
            const modelPath = jsonData.model_path;

            dis = JSON.stringify(dis);
            
            res.render(__dirname + "/live2d_test",{model_path: modelPath,model_list:dis});
        }
    });

    

  
});



// 大模型 页面操作
app.get("/llm", (req, res) => {

    var filePath = "./config.json"


    // 同步地遍历目录并返回目录名
    function getSubdirectories(dirPath) {
        return new Promise((resolve, reject) => {
          fs.readdir(dirPath, { withFileTypes: true }, (err, files) => {
            if (err) {
              return reject(err);
            }
      
            // 过滤出目录项
            const directories = files
              .filter(file => file.isDirectory())
              .map(file => file.name);
      
            resolve(directories);
          });
        });
      }

        // 指定目标目录路径
        const targetDir = './models/';

        var dis;

        // 获取目标目录下的所有目录名
        getSubdirectories(targetDir).then((directories) => {
            
            dis = directories;
          })
          .catch((err) => {
            console.error(err);
          });

    // 读取文件内容
    fs.readFile(filePath, 'utf8', (err, data) => {
        if (err) {
            res.status(500).send('Error reading file,配置文件不存在');
        } else {

            console.log(data);

            const jsonData = JSON.parse(data);
            const modelPath = jsonData.model_path;

            dis = JSON.stringify(dis);
            
            res.render(__dirname + "/live2d_llm",{model_path: modelPath,model_list:dis});
        }
    });

    

  
});


app.get("/", (req, res) => {
    res.render(__dirname + "/index");
});



// 文字转语音 edge页面操作
app.get("/tts_edge", (req, res) => {

  var filePath = "./config.json"


  // 同步地遍历目录并返回目录名
  function getSubdirectories(dirPath) {
      return new Promise((resolve, reject) => {
        fs.readdir(dirPath, { withFileTypes: true }, (err, files) => {
          if (err) {
            return reject(err);
          }
    
          // 过滤出目录项
          const directories = files
            .filter(file => file.isDirectory())
            .map(file => file.name);
    
          resolve(directories);
        });
      });
    }

      // 指定目标目录路径
      const targetDir = './models/';

      var dis;

      // 获取目标目录下的所有目录名
      getSubdirectories(targetDir).then((directories) => {
          
          dis = directories;
        })
        .catch((err) => {
          console.error(err);
        });

  // 读取文件内容
  fs.readFile(filePath, 'utf8', (err, data) => {
      if (err) {
          res.status(500).send('Error reading file,配置文件不存在');
      } else {

          console.log(data);

          const jsonData = JSON.parse(data);
          const modelPath = jsonData.model_path;

          dis = JSON.stringify(dis);
          
          res.render(__dirname + "/live2d_edge_tts",{model_path: modelPath,model_list:dis});
      }
  });

  


});


// 大模型 edge_tts
app.get("/llm_edge_tts", (req, res) => {

  var filePath = "./config.json"


  // 同步地遍历目录并返回目录名
  function getSubdirectories(dirPath) {
      return new Promise((resolve, reject) => {
        fs.readdir(dirPath, { withFileTypes: true }, (err, files) => {
          if (err) {
            return reject(err);
          }
    
          // 过滤出目录项
          const directories = files
            .filter(file => file.isDirectory())
            .map(file => file.name);
    
          resolve(directories);
        });
      });
    }

      // 指定目标目录路径
      const targetDir = './models/';

      var dis;

      // 获取目标目录下的所有目录名
      getSubdirectories(targetDir).then((directories) => {
          
          dis = directories;
        })
        .catch((err) => {
          console.error(err);
        });

  // 读取文件内容
  fs.readFile(filePath, 'utf8', (err, data) => {
      if (err) {
          res.status(500).send('Error reading file,配置文件不存在');
      } else {

          console.log(data);

          const jsonData = JSON.parse(data);
          const modelPath = jsonData.model_path;

          dis = JSON.stringify(dis);
          
          res.render(__dirname + "/live2d_llm_edge_tts",{model_path: modelPath,model_list:dis});
      }
  });

  


});


// 大模型 edge_tts cute版
app.get("/llm_edge_tts_cute", (req, res) => {

  var filePath = "./config.json"


  // 同步地遍历目录并返回目录名
  function getSubdirectories(dirPath) {
      return new Promise((resolve, reject) => {
        fs.readdir(dirPath, { withFileTypes: true }, (err, files) => {
          if (err) {
            return reject(err);
          }
    
          // 过滤出目录项
          const directories = files
            .filter(file => file.isDirectory())
            .map(file => file.name);
    
          resolve(directories);
        });
      });
    }

      // 指定目标目录路径
      const targetDir = './models/';

      var dis;

      // 获取目标目录下的所有目录名
      getSubdirectories(targetDir).then((directories) => {
          
          dis = directories;
        })
        .catch((err) => {
          console.error(err);
        });

  // 读取文件内容
  fs.readFile(filePath, 'utf8', (err, data) => {
      if (err) {
          res.status(500).send('Error reading file,配置文件不存在');
      } else {

          console.log(data);

          const jsonData = JSON.parse(data);
          const modelPath = jsonData.model_path;

          dis = JSON.stringify(dis);
          
          res.render(__dirname + "/live2d_llm_edge_tts_cute",{model_path: modelPath,model_list:dis});
      }
  });

  


});

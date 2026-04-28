import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';
import path from 'path';

function blogPostWriterPlugin() {
  return {
    name: 'blog-post-writer',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/api/save-blog' && req.method === 'POST') {
          let body = '';
          req.on('data', chunk => {
            body += chunk.toString();
          });
          req.on('end', () => {
            try {
              const newPost = JSON.parse(body);
              
              if (newPost.img && newPost.img.startsWith('data:image')) {
                const base64Data = newPost.img.split(';base64,').pop();
                const extMatch = newPost.img.match(/^data:image\/(\w+);base64,/);
                const ext = extMatch ? extMatch[1] : 'png';
                const filename = `blog_${Date.now()}.${ext}`;
                const imageDir = path.resolve(process.cwd(), 'public/images');
                if (!fs.existsSync(imageDir)) {
                  fs.mkdirSync(imageDir, { recursive: true });
                }
                const imagePath = path.resolve(imageDir, filename);
                fs.writeFileSync(imagePath, base64Data, 'base64');
                newPost.img = `/images/${filename}`;
              }

              const blogPostsPath = path.resolve(process.cwd(), 'src/data/blogPosts.js');
              let fileContent = fs.readFileSync(blogPostsPath, 'utf-8');
              
              const insertPoint = 'export const blogPosts = [';
              const replacement = `export const blogPosts = [\n  ${JSON.stringify(newPost, null, 2)},`;
              
              fileContent = fileContent.replace(insertPoint, replacement);
              fs.writeFileSync(blogPostsPath, fileContent);
              
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true }));
            } catch (error) {
              console.error("Error saving blog:", error);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: error.message }));
            }
          });
          return;
        }
        next();
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), blogPostWriterPlugin()],
});

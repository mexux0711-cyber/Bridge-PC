// Superior Bridge · IMe and hirxs · GPL-3.0
// Run from the checkout with JDK 21: java brand/IconAssets.java
// A build-time raster scaler. The original artwork is never overwritten.
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.HexFormat;
import javax.imageio.ImageIO;

class IconAssets {
    static final String ORIGINAL = "36de9da7774f9f55ed929d19ad5a10621b04659bf8b3f2fb698230f907bfcf5b";
    static final int DARK = 0xff101010;
    static BufferedImage art;
    static final String WEB = "app/assets/img/";
    static final String RES = "app/res/";
    static final String DRAW = RES + "drawable-xxxhdpi/";

    // Area average in premultiplied alpha. Use the same scale in both axes.
    // The themed glyph uses coverage of the red shapes, excluding the dark
    // backing plate, so the two strokes remain distinct under a system tint.
    static BufferedImage scale(int size, boolean mono) {
        double step = (double)art.getWidth() / size;
        var out = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        for(int y = 0; y < size; ++y) for(int x = 0; x < size; ++x) {
            double alpha = 0, r = 0, g = 0, b = 0;
            double left = x*step, top = y*step;
            double right = Math.min((x+1)*step,art.getWidth());
            double bottom = Math.min((y+1)*step,art.getHeight());
            for(int j = (int)top; j < bottom; j++) for(int i = (int)left; i < right; i++) {
                int p = art.getRGB(i,j);
                double weight = (Math.min(right,i+1)-Math.max(left,i))*
                                (Math.min(bottom,j+1)-Math.max(top,j))*(p>>>24);
                int red = (p>>16)&255, green = (p>>8)&255, blue = p&255;
                if(mono && (red < 48 || red <= 2*Math.max(green,blue))) continue;
                alpha += weight;
                r += red*weight;
                g += green*weight;
                b += blue*weight;
            }
            int a = (int)Math.round(alpha / (step*step));
            if(a == 0) continue;
            int rgb = mono ? 0xffffff : ((int)Math.round(r/alpha)<<16) |
                         ((int)Math.round(g/alpha)<<8) | (int)Math.round(b/alpha);
            out.setRGB(x,y,(a<<24)|rgb);
        }
        return out;
    }
    static BufferedImage centered(int w, int h, BufferedImage glyph, boolean plate) {
        var canvas = new BufferedImage(w,h,BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = canvas.createGraphics();
        if(plate) {
            g.setColor(new Color(DARK));
            g.fillRect(0,0,w,h);
        }
        g.drawImage(glyph,(w-glyph.getWidth())/2,(h-glyph.getHeight())/2,null);
        g.dispose();
        return canvas;
    }
    static void save(String file, BufferedImage image) throws Exception {
        Path path = Path.of(file);
        Files.createDirectories(path.getParent());
        if(!ImageIO.write(image,"png",path.toFile())) throw new IOException(file);
    }
    static double extent(BufferedImage image) {
        double radius = 0;
        for(int y=0;y<image.getHeight();y++) for(int x=0;x<image.getWidth();x++) {
            if((image.getRGB(x,y)>>>24)==0) continue;
            // Include all four corners of every nontransparent pixel.
            radius = Math.max(radius,Math.hypot(Math.abs(x-215.5)+0.5,Math.abs(y-215.5)+0.5));
        }
        return radius;
    }
    static void layer(boolean mono) throws Exception {
        var image = centered(432,432,scale(198,mono),false);
        String name = mono ? "ic_monochrome" : "ic_foreground";
        double radius = extent(image);
        System.out.printf("%s radius %.3f dp, limit 33 dp%n",name,radius/4);
        if(radius>132 || radius<96) throw new IllegalStateException("Check launcher clear space");
        save(DRAW+name+".png",image);
    }
    public static void main(String[] args) throws Exception {
        byte[] source = Files.readAllBytes(Path.of("brand/Bridge-Red.png"));
        if(!HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(source)).equals(ORIGINAL))
            throw new IOException("Unexpected artwork. Review the original before rebuilding icons.");
        art = ImageIO.read(new ByteArrayInputStream(source));
        if(art.getWidth()!=1254 || art.getHeight()!=1254) throw new IOException("Unexpected size");
        layer(false);
        layer(true);
        save(DRAW+"splash_mark.png",scale(384,false));
        var small = scale(192,false);
        save(RES+"drawable/icon.png",small);
        save(RES+"mipmap-xxxhdpi/ic_launcher.png",small);
        for(int size:new int[]{16,32,256})
            save(WEB+"icons/favicon-"+size+"x"+size+".png",scale(size,false));
        var large = scale(512,false);
        save(WEB+"superior.png",large);
        save(WEB+"icons/android-chrome-512x512.png",large);
        save(WEB+"icons/android-chrome-192x192.png",small);
        save(WEB+"icons/apple-touch-icon-152x152.png",centered(152,152,scale(124,false),true));
        save(WEB+"icons/msapplication-icon-144x144.png",scale(144,false));
        for(int size:new int[]{192,512})
            save(WEB+"icons/android-chrome-maskable-"+size+"x"+size+".png",
                 centered(size,size,scale((int)(size*.62),false),true));
        save(WEB+"social-preview.png",centered(1200,630,large,true));
    }
}

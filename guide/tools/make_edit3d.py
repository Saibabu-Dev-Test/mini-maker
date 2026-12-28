# Mini Maker · builds guide/edit3d_1080p.mp4 (+ guide/edit3d_poster.jpg, guide/edit3d_chapters.json) from record_edit3d.py output.
#   python3 guide/tools/make_edit3d.py REC_DIR [crf]
import os, sys, runpy
os.environ.setdefault("MM_GUIDE_NAME", "edit3d"); os.environ.setdefault("MM_GUIDE_TAG", "Mini Maker · 3D editing")
sys.argv = [os.path.join(os.path.dirname(os.path.abspath(__file__)), "make_guide.py")] + sys.argv[1:]
runpy.run_path(sys.argv[0], run_name="__main__")

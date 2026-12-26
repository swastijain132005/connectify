import User from "../models/user.model.js";
import Profile from "../models/profile.model.js";
import Post from "../models/post.model.js";
import Comment from "../models/comment.model.js";


// ------------------------------
// CREATE POST
// ------------------------------
export const createpost = async (req, res) => {
  try {
    const user = req.user;
    console.log("USER:", user);
    const profile = await Profile.findOne({ userid: user.id });

    if (!profile) return res.status(400).json({ message: "Profile not found" });

    const post = await Post.create({
      userid: user.id,
      body: req.body.body,
      author: profile.name,
      media: req.file ? `/public/images/posts/${req.file.filename}`: "",
      filetype: req.file ? req.file.mimetype.split("/")[1] : "",
      likes: 0,
      active: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    return res.status(200).json({ message: "Post created", post });

  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


// ------------------------------
// GET ALL POSTS (PUBLIC FEED)
// ------------------------------
export const getAllPosts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const skip = (page - 1) * limit;
    res.set("Cache-Control", "no-store");

    const posts = await Post.find()
      .populate("userid", "name username email profilepicture")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalPosts = await Post.countDocuments();

    res.status(200).json({
      posts,
      currentPage: page,
      hasNextPage: page * limit < totalPosts,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// ------------------------------
// DELETE POST (OWNER ONLY)
// ------------------------------
export const deletepost = async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.body;

    const post = await Post.findById(id);
    if (!post) return res.status(400).json({ message: "Post not found" });

    if (post.userid.toString() !== user._id.toString()) {
      return res.status(403).json({ message: "Not allowed" });
    }

    await post.deleteOne();
    return res.status(200).json({ message: "Post deleted" });

  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


// ------------------------------
// COMMENT ON POST (Anyone Allowed)
// ------------------------------
export const commentpost = async (req, res) => {
  try {
    const user = req.user;
    console.log("COMMENT USER:", user);
    const { postId, commentBody } = req.body;
    
    const post = await Post.findById(postId);
    if (!post){
      console.log("POST NOT FOUND FOR COMMENT:", postId);
       return res.status(400).json({ message: "Post not found" });}

    const comment = await Comment.create({
      postid: postId,
      author: user.id,
      userid: user.id,
      content: commentBody,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
console.log("COMMENT CREATED:", comment);
    return res.status(200).json({ message: "Comment created", comment });

  } catch (error)
   {console.error("COMMENT ERROR:", error); 
    return res.status(500).json({ message: error.message });
  }
};


// ------------------------------
// GET ALL COMMENTS OF A POST
// ------------------------------
export const getAllComments = async (req, res) => {
  try {
    const { postId } = req.params;

    const comments = await Comment.find({ postid: postId }).populate("author", "name username profilepicture")
      .sort({ createdAt: -1 });

    return res.status(200).json({ comments });

  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


// ------------------------------
// DELETE COMMENT (Only your own comment)
// ------------------------------
export const deleteComment = async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.body;
console.log("User:", user);


    const comment = await Comment.findById(id);
        console.log("Comment:", comment);


    if (!comment) return res.status(400).json({ message: "Comment not found" });

    if (comment.userid.toString() !== user.id.toString()) {
      return res.status(403).json({ message: "Not allowed" });
    }

    await comment.deleteOne();
    return res.status(200).json({ message: "Comment deleted" });

  } catch (err) {
    console.log(err.response?.data || err.message);
    return res.status(500).json({ message: err.message });
  }
};


// ------------------------------
// INCREMENT LIKES (Anyone can like)
// ------------------------------

export const incrementLikes = async (req, res) => {
  try {
    const { id } = req.body;
    const userId = req.user.id;

    const post = await Post.findOneAndUpdate(
      {
        _id: id,
        likedBy: { $ne: userId }
      },
      {
        $addToSet: { likedBy: userId },
        $inc: { likes: 1 }
      },
      {
        new: true
      }
    );

    if (!post) {
      const exists = await Post.exists({ _id: id });

      if (!exists) {
        return res.status(404).json({
          message: "Post not found"
        });
      }

      return res.status(409).json({
        message: "You have already liked this post"
      });
    }

    return res.status(200).json({
      message: "Post liked successfully",
      post
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
};



// ------------------------------
// DECREMENT LIKES
// ------------------------------

export const decrementLikes = async (req, res) => {
  try {
    const { id } = req.body;
    const userId = req.user.id;

    const post = await Post.findOneAndUpdate(
      {
        _id: id,
        likedBy: userId
      },
      {
        $pull: { likedBy: userId },
        $inc: { likes: -1 }
      },
      {
        new: true
      }
    );

    if (!post) {
      const exists = await Post.exists({ _id: id });

      if (!exists) {
        return res.status(404).json({
          message: "Post not found"
        });
      }

      return res.status(409).json({
        message: "You have not liked this post"
      });
    }

    return res.status(200).json({
      message: "Post unliked successfully",
      post
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
};

export const getPostsbyuserid = async (req, res) => {
  try {
    const { userid } = req.params;

    const posts = await Post.find({ userid })
      .populate("userid", "name username email profilepicture")
      .sort({ createdAt: -1 });

    return res.status(200).json({ posts });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
